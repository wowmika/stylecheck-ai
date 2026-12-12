import {describe,it,expect} from 'vitest';
import {sample} from '../../src/lib/ai/demo';
import {validated, type Metrics} from '../../src/lib/ai/schemas';
import {overall,differences} from '../../src/lib/ai/scoring';
import {clusters,harmony,toHex} from '../../src/lib/cv/colorAnalysis';
import {summarize} from '../../src/lib/cv/poseDetection';
const metrics:Metrics={palette:['#ffffff','#222222','#cccccc','#000000','#999999'],pose:null,harmony:'Neutral contrast',contrast:21};
const ctx={occasion:'Office',budget:500} as const;
const first=validated.parse(sample(ctx,metrics,false));
const next=validated.parse(sample(ctx,metrics,true));

describe('Style score',()=>{
  it('weights six categories before rounding',()=>{
    expect(overall(first.categories)).toBe(86);
    expect(overall(next.categories)).toBe(92);
    expect(()=>overall(first.categories.slice(1))).toThrow();
  });
  it('matches categories by key even when the ordering changes',()=>{
    const changes=differences(first.categories,[...next.categories].reverse());
    expect(changes.map(d=>d.delta)).toEqual([6,1,6,10,9,6]);
    expect(differences(next.categories,first.categories)[0].delta).toBe(-6);
    expect(differences(first.categories,first.categories)[0].delta).toBe(0);
  });
  it('rejects invalid scores, missing fields, duplicate keys and excessive costs',()=>{
    const invalid=structuredClone(first);
    invalid.categories[0].score=101;
    expect(validated.safeParse(invalid).success).toBe(false);
    expect(validated.safeParse({}).success).toBe(false);
    const duplicate=structuredClone(first);
    duplicate.categories[0]=duplicate.categories[1];
    expect(validated.safeParse(duplicate).success).toBe(false);
    const over=structuredClone(first);
    over.budgetMakeover.suggestions[0].estimatedCostInr=501;
    expect(validated.safeParse(over).success).toBe(false);
  });
});
describe('Photo measurements',()=>{
  it('formats dominant colours from Canvas pixels',()=>{
    const colors=clusters([[3,4,5],[3,4,5],[3,4,5],[255,1,0],[220,230,235]]);
    expect(colors).toHaveLength(5);
    expect(toHex(colors[0])).toBe('#030405');
  });
  it('recognises neutral, complementary and monochrome palettes',()=>{
    expect(harmony([[0,0,0],[240,240,240]])).toBe('Neutral contrast');
    expect(harmony([[255,0,0],[0,255,255]])).toBe('Complementary');
    expect(harmony([[155,0,0],[250,0,10]])).toBe('Monochrome');
  });
  it('avoids estimating pose from missing landmarks',()=>{
    expect(summarize([],640,800)).toBeNull();
  });
});
