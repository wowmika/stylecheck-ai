'use client';
import {createContext,useContext,useEffect,useState,useRef} from 'react';
import {Fragment} from 'react';
import {usePathname} from 'next/navigation';
import Link from 'next/link';
import {CircleUserRound,Sparkle,X} from 'lucide-react';
import {client} from '@/lib/supabase/client';
import {item as itemSchema,type Context,type Item,type Metrics,type Result} from '@/lib/ai/schemas';
import type {Point} from '@/lib/cv/poseDetection';
import type {differences} from '@/lib/ai/scoring';

export type Shot={image:string;cv:Metrics;points:Point[]};
export type Look=Context & {photo:Shot; result:Result; privacy:boolean; mock:boolean; id?:string};
export type Comparison={after:Look;changes:string;remainingTip:string;delta:number;categories:ReturnType<typeof differences>};
type State={
  demo:boolean;user:string|null;look:Look|null;comparison:Comparison|null;items:Item[];
  update:(look:Look|null,comparison?:Comparison)=>void;
  saveItems:(items:Item[])=>Promise<void>;
  removeItem:(index:number)=>Promise<void>;
  signIn:()=>void
};
const Session=createContext<State|null>(null);
export const useStudio=()=>useContext(Session)!;
function unique(items:Item[]){
  return Array.from(new Map(items.map(item=>[JSON.stringify(item),item])).values());
}
export function Studio({demo,quota,children}:{demo:boolean;quota:string;children:React.ReactNode}){
  const path=usePathname();
  const dialog=useRef<HTMLDialogElement>(null);
  const [look,setLook]=useState<Look|null>(null);
  const [comparison,setComparison]=useState<Comparison|null>(null);
  const [user,setUser]=useState<string|null>(null);
  const [items,setItems]=useState<Item[]>([]);
  const [message,setMessage]=useState('');
  const [db]=useState(()=>demo?null:client());
  const [syncError,setSyncError]=useState('');
  const lastUser=useRef<string|null>(null);
  function update(next:Look|null,compare?:Comparison){
    setLook(next);setComparison(compare??null);
  }
  useEffect(()=>{
    let active=true;
    const guest=()=>{
      try {setItems(itemSchema.array().max(60).parse(JSON.parse(sessionStorage.getItem('wardrobe')||'[]')));}
      catch{setSyncError('Session wardrobe unavailable');setItems([]);}
    };
    if(!db){queueMicrotask(guest);return;}
    const {data}=db.auth.onAuthStateChange((_event:string,session:{user:{id:string}}|null)=>{
      const id=session?.user.id??null;
      if(lastUser.current!==id){
        lastUser.current=id;
        update(null);
      }
      setUser(id);
      if(!id){guest();return;}
      setItems([]);
      setTimeout(async()=>{
        const response=await db.from('wardrobe_items').select('*').eq('user_id',id);
        if(!active || lastUser.current!==id)return;
        setSyncError(response.error?'Wardrobe sync unavailable':'');
        if(response.data) setItems(response.data.map((row:{category:Item['category'];color_name:string;color_hex:string;description:string})=>({
          category:row.category,color:row.color_name,colorHex:row.color_hex,description:row.description
        })));
      },0);
    });
    return ()=>{active=false;data.subscription.unsubscribe();};
  },[db]);
  async function saveItems(added:Item[]){
    const next=unique([...items,...added]);
    if(next.length>60) throw Error('Remove an item before adding more than 60 pieces.');
    if(db && user){
      const rows=added.map(i=>({user_id:user,category:i.category,color_name:i.color,color_hex:i.colorHex,description:i.description}));
      const {error}=await db.from('wardrobe_items').upsert(rows,{onConflict:'user_id,category,color_hex,description',ignoreDuplicates:true});
      if(error) throw Error('Wardrobe save failed. Try again.');
    } else sessionStorage.setItem('wardrobe',JSON.stringify(next));
    setItems(next);
  }
  async function removeItem(index:number){
    const next=items.filter((_,i)=>i!==index);
    const item=items[index];
    if(db && user){
      const {error}=await db.from('wardrobe_items').delete().match({user_id:user,category:item.category,color_hex:item.colorHex,description:item.description});
      if(error) throw Error('Could not remove the item.');
    }else sessionStorage.setItem('wardrobe',JSON.stringify(next));
    setItems(next);
  }
  function signIn(){setMessage('');dialog.current?.showModal();}
  return <Session.Provider value={{demo,look,comparison,items,update,user,saveItems,removeItem,signIn}}>
    <header><nav>
      <Link href="/" className="brand"><Sparkle size={25} fill="currentColor"/>StyleCheck<sup>AI</sup></Link>
      <div className="navlinks">{[['/analyze','Style check'],['/wardrobe','Wardrobe'],['/pricing','Plans']].map(([href,label])=>
        <Link key={href} className={path===href?'current':''} href={href}>{label}</Link>)}</div>
      <button className="account" onClick={signIn}><CircleUserRound size={19}/>{user?'Account':db?'Sign in':'Guest'}</button>
    </nav></header>
    <div className="statusLine">
      <span>{demo?'Mock AI':'Live AI'}</span>
      <span>{user?'Signed in':'Guest'}</span>
      {!user && quota==='instance'&&<span>Local usage limit</span>}
      {quota==='bypass'&&<span>Test limits off</span>}
      {syncError&&<span role="alert">{syncError}</span>}
    </div>
    <Fragment key={user??'guest'}>{children}</Fragment>
    <dialog ref={dialog}><button className="close" aria-label="Close" onClick={()=>dialog.current?.close()}><X/></button>
    <h2>{user?'Your account':db?'Sign in':'Guest session'}</h2>
    {user?<button className="primary" onClick={async()=>{await db?.auth.signOut();update(null);dialog.current?.close();}}>Sign out</button>:
    db?<form onSubmit={async e=>{
      e.preventDefault();
      const email=String(new FormData(e.currentTarget).get('email'));
      const {error}=await db.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+'/auth/confirm'}});
      setMessage(error?'Could not send the link. Try again.':'Open the email link in this browser.');
    }}><label>Email<input type="email" name="email" required/></label><button className="primary">Send sign-in link</button><output>{message}</output></form>:
    <p>Saved wardrobe items stay in this tab. Photos and results clear when you reload.</p>}
    </dialog>
  </Session.Provider>;
}
