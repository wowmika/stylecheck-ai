import { z } from 'zod';

export const occasions = ['Casual/Instagram','Wedding','Date','Interview','Party','Gym','Office'] as const;
export const budgets = [500,1000,2000] as const;
export const weights = {
  outfitCoordination: 25, colourCombination: 20, fitAndSilhouette: 15,
  accessories: 10, poseAndPosture: 15, backgroundAndLighting: 15
};
export const names = {
  outfitCoordination: 'Outfit coordination', colourCombination: 'Colour combination',
  fitAndSilhouette: 'Fit & silhouette', accessories: 'Accessories',
  poseAndPosture: 'Pose & posture', backgroundAndLighting: 'Background & lighting'
};
export const keys = Object.keys(weights) as (keyof typeof weights)[];
const key = z.enum(keys);
const score = z.number().int().min(0).max(100);
// Apply the same checks to advice, comparison notes and detected item descriptions.
const prohibited = /\b(?:attractiv\w*|unattractive|beauty|handsome|ugly|hotness|fac(?:e|ial)|jawline|skin|complexion|weight|bmi|fat|obese|slimmer|body\s*(?:type|shape|size|fat|weight)|physique|base64)\b|data\s*:\s*image|[a-z0-9+/]{100}/i;
// Exempt only unambiguous directions and design vocabulary. Check every
// remaining word, including any personal judgement in the same sentence.
const neutralDirection=/\b(?:face the (?:camera|lens|light)|shift (?:your )?weight (?:onto|to) (?:your |the |one )?(?:left |right |back |front )?(?:foot|leg)|visual weight)\b/gi;
const text = z.string().min(1).max(500).refine(value=>{
  const normalized=value.normalize('NFKC').replace(/\p{Cf}/gu,'').replace(/[-_]/g,' ');
  return !prohibited.test(normalized.replace(neutralDirection,' '));
},'Only styling feedback is permitted');
const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const occasion = z.enum(occasions);
const budget = z.union([z.literal(500),z.literal(1000),z.literal(2000)]);
export const item = z.object({
  category:z.enum(['Tops','Bottoms','Footwear','Accessories']),
  color: text, colorHex: hex, description: text
}).strict();
export type Item = z.infer<typeof item>;
export const context = z.object({occasion, budget});
export type Context = z.infer<typeof context>;
export const metrics = z.object({
  colourSource:z.enum(['OpenCV','Canvas']).optional(),
  pose: z.object({shoulderAlignmentDeg:z.number().min(0).max(90),postureScoreHint:score,
    torsoLeanDeg:z.number().min(0).max(90).nullable().optional(),
    bodyAngle:z.enum(['front-facing','angled']),headTiltDeg:z.number().min(0).max(90).nullable(),
    stance:z.string().max(60)}).nullable(),
  palette:z.array(hex).length(5), harmony:text, contrast:z.number().min(1).max(21)
});
export type Metrics = z.infer<typeof metrics>;
export const photo = z.object({
  image:z.string().max(1750000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/),
  cv:metrics
});
export const category = z.object({key,score,reasoning:text,quickFix:text}).strict();
export type Category = z.infer<typeof category>;
export const output = z.object({
  verdictTitle:text, editorialSummary:text,
  categories:z.array(category).length(6),
  topThreeImprovements:z.array(text).length(3),
  poseCoaching:z.object({currentIssue:text,suggestedAdjustment:text,cameraAngleTip:text}).strict(),
  colourHarmony:z.object({paletteHex:z.array(hex).length(5),harmonyType:text,verdict:text,swapSuggestion:text}).strict(),
  occasionFit:z.object({occasion,suitabilityScore:score,verdict:text}).strict(),
  instagramReadiness:z.object({score,framingTip:text,lightingTip:text,cropSuggestion:text}).strict(),
  budgetMakeover:z.object({budgetInr:budget,suggestions:z.array(z.object({
    item:text,estimatedCostInr:z.number().int().min(0).max(2000),impact:text
  }).strict()).min(1).max(5)}).strict(),
  detectedWardrobeItems:z.array(item).max(12),
  improveScoreChecklist:z.array(z.object({stepNumber:z.number().int(),action:text,targetCategory:key,expectedGain:text}).strict()).min(1).max(6)
}).strict();
export const validated = output.refine(data=>new Set(data.categories.map(c=>c.key)).size===6,'Repeated category')
  .refine(data=>data.budgetMakeover.suggestions.reduce((s,v)=>s+v.estimatedCostInr,0)<=data.budgetMakeover.budgetInr,'Over budget');

export type Result = z.infer<typeof output> & {overallScore:number};
export const analysisRequest = context.extend({photo,privacy:z.boolean().default(true)});
const scored = validated.safeExtend({overallScore:score});
export const compareRequest = analysisRequest.extend({before:photo,original:scored})
  .refine(v=>v.original.occasionFit.occasion===v.occasion && v.original.budgetMakeover.budgetInr===v.budget);
export const comparisonNotes = z.object({changes:text,remainingTip:text}).strict();
export const wardrobeRequest = z.object({occasion,items:z.array(item).min(1).max(60)});
export const pairing = z.object({indices:z.array(z.number().int().min(0)).min(1).max(6),advice:text}).strict();

export const modeSchema=z.enum(['live','mock']);
export const analysisResponse=z.object({
  analysisMode:modeSchema,
  result:scored,
  comparison:comparisonNotes.extend({
    delta:z.number().int().min(-100).max(100),
    categories:z.array(z.object({
      key,before:score,after:score,delta:z.number().int().min(-100).max(100),reason:text
    })).length(6)
  }).nullable()
}).strict();
export const wardrobeResponse=pairing.extend({analysisMode:modeSchema});
// Only these static messages can be copied into the public smoke report.
export const diagnostics={
  KEY_MISMATCH:'Gemini received an incompatible key configuration. Check server environment overrides and restart.',
  KEY_MISSING:'Live analysis needs a server API key.',
  QUOTA_SERVICE:'Check Supabase quota permissions and configuration.',
  DAILY_LIMIT:'Daily limit reached. Try again after midnight UTC.',
  PROVIDER_LIMIT:'The AI service is busy. Check provider quota and rate limits.',
  PROVIDER_AUTH:'Check the provider key and model access.',
  PROVIDER_REQUEST:'Check the model ID, image support and JSON mode.',
  PROVIDER_TIMEOUT:'Analysis timed out. Please try again.',
  PROVIDER_NETWORK:'Check the provider URL and network connection.',
  PROVIDER_UNAVAILABLE:'The provider is unavailable. Retry shortly.',
  TRUNCATED:'The report hit the output token limit. Check the model budget.',
  INCOMPLETE:'The provider returned an incomplete response. Check the finish reason.',
  INVALID_JSON:'The service returned an incomplete JSON report. Please retry.',
  INVALID_REPORT:'The report failed validation. Check the field and rule.',
  INVALID_CONTEXT:'The report changed the occasion, budget or wardrobe selection.',
  UNUSABLE:'Try a clearer photograph with the clothes in view.',
  ANALYSIS_FAILED:'Analysis failed. Check server configuration.'
} as const;
export const diagnosticCode=z.enum(Object.keys(diagnostics) as (keyof typeof diagnostics)[]);
// Derive safe field names from the contracts. Never echo model-supplied keys or values.
const fields=new Set(['root','analysis','notes','usable']);
function collectFields(schema:unknown){
  if(schema instanceof z.ZodArray)collectFields(schema.element);
  if(schema instanceof z.ZodObject){
    for(const [name,child] of Object.entries(schema.shape)){
      fields.add(name);
      collectFields(child);
    }
  }
}
collectFields(analysisResponse);
collectFields(wardrobeResponse);
export const validationDetail=z.object({
  field:z.string().max(150).refine(path=>path.split('.').every(part=>fields.has(part)||/^\d{1,3}$/.test(part))),
  rule:z.enum(['invalid_type','invalid_value','too_big','too_small','invalid_format','invalid_union',
    'unrecognized_keys','custom','styling_policy','over_budget','duplicate_category'])
}).strict();
export const failure=z.object({error:text,code:diagnosticCode.optional(),analysisMode:modeSchema,
  validation:validationDetail.optional()});
