import { type Context, type Metrics, keys, type Item } from './schemas';

const advice = [
  ['The dark knit and belt repeat a single accent across both layers.', 'Keep the blazer open to show the belt.'],
  ['The warm jacket bridges the dark knit and ivory trousers.', 'Repeat one of these neutrals in the bag.'],
  ['The contrasting waistband defines the transition between layers.', 'Smooth the front tuck before the next shot.'],
  ['The bag and sunglasses share a dark finish.', 'Move the bag strap clear of the lapel.'],
  ['The angled stance shows the jacket drape.', 'Turn slightly toward the light and lower the nearer shoulder.'],
  ['Side lighting shows texture, but the background has a strong diagonal.', 'Step into even shade against a plain wall.']
];
export function sample(ctx:Context,cv:Metrics,after:boolean) {
  const points=after?[94,93,91,88,91,94]:[88,92,85,78,82,88];
  const improvements=[advice[3][1],advice[4][1],advice[5][1]];
  return {
    verdictTitle:after?'A sharper frame':'Tailored ease',
    editorialSummary:'A demonstration using the editorial blazer look. The tonal layers keep the gold details in focus.',
    categories:keys.map((key,i)=>({key,score:points[i],reasoning:after?
      ['The open lapels reveal the repeated accents.','The bag echoes the darker layer.','The tuck now lies flat.','The strap clears the lapel.','The turn opens the jacket line.','Even light separates the layers.'][i]:advice[i][0],quickFix:advice[i][1]})),
    topThreeImprovements:improvements,
    poseCoaching:{currentIssue:'The shoulder bag overlaps the jacket.',suggestedAdjustment:improvements[1],cameraAngleTip:'Keep the camera level at chest height.'},
    colourHarmony:{paletteHex:cv.palette,harmonyType:cv.harmony,verdict:'Try the darkest swatch as an anchor.',swapSuggestion:'Echo a lighter swatch in a scarf.'},
    occasionFit:{occasion:ctx.occasion,suitabilityScore:84,verdict:'Adjust the formality with a different outer layer.'},
    instagramReadiness:{score:after?94:83,framingTip:'Keep the lapel and cuff inside the frame.',lightingTip:improvements[2],cropSuggestion:'Try a vertical 4:5 crop.'},
    budgetMakeover:{budgetInr:ctx.budget,suggestions:[{item:'Pocket square',estimatedCostInr:350,impact:'Repeat the light trouser colour.'}]},
    detectedWardrobeItems:[
      {category:'Tops',color:'Camel',colorHex:'#a37b56',description:'Tailored blazer'},
      {category:'Bottoms',color:'Ivory',colorHex:'#ecdec7',description:'Pleated trousers'},
      {category:'Accessories',color:'Black',colorHex:'#222222',description:'Shoulder bag'}
    ],
    improveScoreChecklist:improvements.map((action,i)=>({stepNumber:i+1,action,targetCategory:keys[i+3],expectedGain:'A clearer line in the photograph'}))
  };
}

export function sampleOutfit(items:Item[]) {
  const seen=new Set<string>();
  const indices=items.flatMap((item,i)=>{
    if(seen.has(item.category)) return [];
    seen.add(item.category);
    return [i];
  });
  return {indices,advice:'Start with these pieces. Repeat a colour from the first item in an accessory.'};
}
