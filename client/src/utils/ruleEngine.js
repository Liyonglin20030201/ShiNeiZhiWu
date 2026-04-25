const DISEASE_RULES = [
  {
    id: 'leaf-spot',
    name: '叶斑病',
    description: '由真菌或细菌引起的叶片斑点病害',
    conditions: {
      required: ['斑点'],
      optional: ['褐色', '黑色', '黄色', '边缘'],
      weightFactors: {
        '褐色斑点': 1.5,
        '黑色斑点': 1.3,
        '黄色边缘': 1.2,
        '斑点': 1.0
      }
    },
    excludeConditions: ['白色粉末', '霉菌'],
    baseProbability: 0.6,
    imageFeatures: {
      required: [],
      optional: ['褐色', '黑色', '斑点', '叶片'],
      bonus: 0.2
    }
  },
  {
    id: 'anthracnose',
    name: '炭疽病',
    description: '炭疽菌引起的病害，常见于叶片和茎部',
    conditions: {
      required: ['斑点'],
      optional: ['褐色', '边缘', '卷曲', '凹陷', '黑色小点'],
      weightFactors: {
        '褐色边缘': 1.6,
        '边缘卷曲': 1.5,
        '褐色斑点': 1.4,
        '斑点': 1.0,
        '卷曲': 1.2
      }
    },
    excludeConditions: ['白色粉末'],
    baseProbability: 0.55,
    imageFeatures: {
      required: [],
      optional: ['褐色', '斑点', '卷曲', '叶片'],
      bonus: 0.25
    }
  },
  {
    id: 'powdery-mildew',
    name: '白粉病',
    description: '真菌病害，叶片表面出现白色粉末状物质',
    conditions: {
      required: ['白色', '粉末'],
      optional: ['卷曲', '变形', '黄色'],
      weightFactors: {
        '白色粉末': 2.0,
        '白粉': 2.0,
        '白色': 1.2,
        '粉末': 1.3
      }
    },
    excludeConditions: ['腐烂', '黑色斑点'],
    baseProbability: 0.7,
    imageFeatures: {
      required: [],
      optional: ['白色', '粉末', '卷曲', '叶片'],
      bonus: 0.3
    }
  },
  {
    id: 'root-rot',
    name: '根腐病',
    description: '根部腐烂病害，多由浇水过多引起',
    conditions: {
      required: ['枯萎'],
      optional: ['腐烂', '萎蔫', '叶片发黄', '根系发黑'],
      weightFactors: {
        '枯萎': 1.5,
        '萎蔫': 1.4,
        '腐烂': 1.6,
        '叶片发黄': 1.1
      }
    },
    excludeConditions: ['白色粉末'],
    baseProbability: 0.45,
    imageFeatures: {
      required: [],
      optional: ['黄色', '枯萎', '萎蔫'],
      bonus: 0.2
    }
  },
  {
    id: 'leaf-curl',
    name: '卷叶病',
    description: '叶片卷曲变形的病害',
    conditions: {
      required: ['卷曲'],
      optional: ['边缘', '皱缩', '变形', '生长畸形'],
      weightFactors: {
        '边缘卷曲': 1.8,
        '叶缘卷曲': 1.8,
        '卷曲': 1.5,
        '皱缩': 1.3,
        '变形': 1.2
      }
    },
    excludeConditions: ['白色粉末'],
    baseProbability: 0.5,
    imageFeatures: {
      required: [],
      optional: ['卷曲', '变形', '叶片'],
      bonus: 0.25
    }
  },
  {
    id: 'rust-disease',
    name: '锈病',
    description: '真菌病害，叶片出现锈色斑点',
    conditions: {
      required: ['斑点'],
      optional: ['橙色', '红色', '褐色', '粉末状'],
      weightFactors: {
        '橙色斑点': 1.8,
        '红色斑点': 1.7,
        '褐色斑点': 1.3,
        '斑点': 1.0
      }
    },
    excludeConditions: ['白色粉末'],
    baseProbability: 0.4,
    imageFeatures: {
      required: [],
      optional: ['橙色', '红色', '褐色', '斑点'],
      bonus: 0.2
    }
  }
];

class RuleEngine {
  constructor() {
    this.rules = DISEASE_RULES;
  }
  
  diagnose(symptoms, imageFeatures = [], textKeywords = []) {
    const allSymptoms = [...symptoms, ...textKeywords];
    const results = [];
    
    for (const rule of this.rules) {
      const diagnosis = this.evaluateRule(rule, allSymptoms, imageFeatures);
      if (diagnosis.probability > 0) {
        results.push(diagnosis);
      }
    }
    
    results.sort((a, b) => b.probability - a.probability);
    
    return {
      topDiseases: results.slice(0, 3),
      allResults: results,
      inputSymptoms: symptoms,
      inputImageFeatures: imageFeatures,
      diagnosisTime: new Date().toISOString()
    };
  }
  
  evaluateRule(rule, symptoms, imageFeatures) {
    let probability = rule.baseProbability;
    let matchedConditions = [];
    let missedConditions = [];
    
    for (const exclude of rule.excludeConditions) {
      if (symptoms.some(s => s.includes(exclude) || exclude.includes(s))) {
        return {
          id: rule.id,
          name: rule.name,
          description: rule.description,
          probability: 0,
          matchedConditions: [],
          missedConditions: [exclude],
          excluded: true
        };
      }
    }
    
    for (const required of rule.conditions.required) {
      const matched = symptoms.some(s => 
        s.includes(required) || required.includes(s)
      );
      
      if (!matched) {
        missedConditions.push(required);
      } else {
        matchedConditions.push(required);
      }
    }
    
    if (missedConditions.length > 0) {
      probability *= 0.3;
    }
    
    let optionalScore = 0;
    let optionalMatched = 0;
    
    for (const optional of rule.conditions.optional) {
      const matched = symptoms.some(s => 
        s.includes(optional) || optional.includes(s)
      );
      
      if (matched) {
        optionalMatched++;
        const symptomText = symptoms.find(s => 
          s.includes(optional) || optional.includes(s)
        );
        if (symptomText && rule.conditions.weightFactors[symptomText]) {
          optionalScore += rule.conditions.weightFactors[symptomText];
        } else if (rule.conditions.weightFactors[optional]) {
          optionalScore += rule.conditions.weightFactors[optional];
        } else {
          optionalScore += 0.5;
        }
        matchedConditions.push(optional);
      }
    }
    
    if (rule.conditions.optional.length > 0) {
      const optionalRatio = optionalMatched / rule.conditions.optional.length;
      probability += optionalRatio * 0.3;
    }
    
    if (imageFeatures && imageFeatures.length > 0) {
      let imageBonus = 0;
      
      for (const feature of imageFeatures) {
        if (rule.imageFeatures.optional.includes(feature)) {
          imageBonus += rule.imageFeatures.bonus / rule.imageFeatures.optional.length;
          if (!matchedConditions.includes(`[图像]${feature}`)) {
            matchedConditions.push(`[图像]${feature}`);
          }
        }
      }
      
      probability += imageBonus;
    }
    
    const textKeywords = symptoms.filter(s => 
      !matchedConditions.includes(s) && 
      !rule.conditions.required.includes(s) &&
      !rule.conditions.optional.includes(s)
    );
    
    if (textKeywords.length > 0) {
      for (const keyword of textKeywords) {
        for (const [key, weight] of Object.entries(rule.conditions.weightFactors)) {
          if (keyword.includes(key) || key.includes(keyword)) {
            probability += weight * 0.1;
          }
        }
      }
    }
    
    probability = Math.min(1, Math.max(0, probability));
    
    return {
      id: rule.id,
      name: rule.name,
      description: rule.description,
      probability: probability,
      probabilityPercent: Math.round(probability * 100),
      matchedConditions: matchedConditions,
      missedConditions: missedConditions,
      excluded: false
    };
  }
  
  getDiseaseInfo(diseaseId) {
    return this.rules.find(r => r.id === diseaseId) || null;
  }
  
  getAllDiseases() {
    return this.rules.map(r => ({
      id: r.id,
      name: r.name,
      description: r.description,
      symptoms: [...r.conditions.required, ...r.conditions.optional]
    }));
  }
  
  suggestQuestions(currentSymptoms) {
    const suggestions = [];
    const usedSymptoms = new Set(currentSymptoms);
    
    for (const rule of this.rules) {
      for (const optional of rule.conditions.optional) {
        if (!usedSymptoms.has(optional)) {
          let related = false;
          for (const required of rule.conditions.required) {
            if (currentSymptoms.some(s => 
              s.includes(required) || required.includes(s)
            )) {
              related = true;
              break;
            }
          }
          
          if (related && !suggestions.some(s => s.symptom === optional)) {
            suggestions.push({
              symptom: optional,
              relatedDisease: rule.name,
              question: this.generateQuestion(optional)
            });
          }
        }
      }
    }
    
    return suggestions.slice(0, 5);
  }
  
  generateQuestion(symptom) {
    const questionTemplates = {
      '斑点': '叶片上是否有斑点出现？',
      '褐色': '斑点或病斑是否呈褐色？',
      '黑色': '是否有黑色的斑点或霉层？',
      '白色': '叶片上是否有白色的粉末或斑点？',
      '黄色': '叶片是否有发黄的现象？',
      '卷曲': '叶片是否有卷曲的情况？',
      '边缘': '病斑是否出现在叶片边缘？',
      '腐烂': '是否有腐烂的部位？',
      '枯萎': '植株是否有枯萎的迹象？',
      '变形': '叶片是否有变形的情况？',
      '粉末': '是否有粉末状的物质？',
      '霉': '是否有霉菌或霉斑？',
      '虫': '是否发现有虫害？',
      '萎蔫': '叶片是否有萎蔫下垂的情况？'
    };
    
    return questionTemplates[symptom] || `是否有${symptom}的症状？`;
  }
}

export const ruleEngine = new RuleEngine();
export default RuleEngine;
