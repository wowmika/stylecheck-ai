import { type Category, weights, keys } from './schemas';

export function overall(categories:Category[]) {
  if (new Set(categories.map(c=>c.key)).size !== keys.length || categories.length !== keys.length)
    throw new Error('Six distinct category scores are required.');
  return Math.round(categories.reduce((sum,c)=>sum+c.score*weights[c.key],0)/100);
}

export function differences(before:Category[],after:Category[]) {
  return keys.map(key=>{
    const first=before.find(c=>c.key===key)!;
    const second=after.find(c=>c.key===key)!;
    return {key,before:first.score,after:second.score,delta:second.score-first.score,reason:second.reasoning};
  });
}
