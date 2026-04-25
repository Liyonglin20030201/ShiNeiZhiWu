import nlp from 'compromise';

const SYMPTOM_PATTERNS = {
  colors: {
    '褐色': ['褐色', '棕色', '咖啡色', '黄褐色'],
    '黑色': ['黑色', '黑', '深黑色'],
    '白色': ['白色', '白', '灰白色'],
    '黄色': ['黄色', '黄', '淡黄色', '发黄'],
    '红色': ['红色', '红', '红褐色'],
    '橙色': ['橙色', '橙', '橘色'],
    '紫色': ['紫色', '紫']
  },
  
  symptoms: {
    '斑点': ['斑点', '斑', '点', '点点', '斑块'],
    '卷曲': ['卷曲', '卷', '蜷缩', '皱缩', '卷边'],
    '腐烂': ['腐烂', '烂', '腐坏', '溃烂', '腐败'],
    '枯萎': ['枯萎', '枯', '萎蔫', '蔫', '萎', '干枯'],
    '变形': ['变形', '畸形', '扭曲', '皱', '褶皱'],
    '粉末': ['粉末', '粉', '粉状', '粉状物'],
    '霉': ['霉', '霉菌', '霉斑', '发霉'],
    '虫': ['虫', '虫子', '虫害', '蚜虫', '粉虱', '蚧壳虫', '红蜘蛛'],
    '洞': ['洞', '孔洞', '穿孔', '虫洞'],
    '落叶': ['落叶', '掉叶', '叶片脱落', '掉叶子'],
    '萎蔫': ['萎蔫', '蔫', '垂下来', '耷拉', '下垂'],
    '发黄': ['发黄', '变黄', '叶黄', '黄叶'],
    '发黑': ['发黑', '变黑', '黑腐'],
    '发臭': ['发臭', '有异味', '异味', '臭'],
    '生长缓慢': ['生长缓慢', '不长', '停止生长', '长势差'],
    '徒长': ['徒长', '疯长', '细长'],
    '灼伤': ['灼伤', '晒伤', '日灼'],
    '冻害': ['冻害', '冻伤', '冻坏'],
    '药害': ['药害', '药伤', '烧叶']
  },
  
  locations: {
    '边缘': ['边缘', '叶缘', '边', '叶子边缘', '叶片边缘'],
    '中心': ['中心', '中间', '叶中心', '叶片中心'],
    '背面': ['背面', '叶背', '叶子背面', '叶片背面'],
    '表面': ['表面', '叶面', '叶子表面', '叶片表面'],
    '尖端': ['尖端', '叶尖', '叶子尖端', '叶片尖端'],
    '基部': ['基部', '叶基', '叶子基部', '叶片基部'],
    '叶脉': ['叶脉', '叶脉处', '沿着叶脉'],
    '茎': ['茎', '茎部', '茎干'],
    '根': ['根', '根部', '根系'],
    '叶柄': ['叶柄', '叶子柄']
  },
  
  plantParts: {
    '叶片': ['叶片', '叶', '叶子', '叶片上', '叶子上'],
    '花朵': ['花朵', '花', '花瓣', '花苞'],
    '茎': ['茎', '茎部', '茎干', '枝条'],
    '根': ['根', '根部', '根系'],
    '果实': ['果实', '果', '果子'],
    '新芽': ['新芽', '新叶', '嫩芽', '嫩梢']
  },
  
  severity: {
    '严重': ['严重', '很严重', '非常严重', '厉害'],
    '轻微': ['轻微', '有点', '稍微', '一点点', '不多'],
    '开始': ['开始', '刚开始', '初期', '早期'],
    '很多': ['很多', '大量', '许多', '好多'],
    '少量': ['少量', '少许', '几个', '一些']
  }
};

const PLANT_NAMES = [
  '绿萝', '吊兰', '多肉', '仙人掌', '仙人球', '君子兰', '兰花',
  '发财树', '富贵竹', '龟背竹', '芦荟', '文竹', '薄荷',
  '茉莉花', '栀子花', '月季', '玫瑰', '菊花', '牡丹',
  '虎皮兰', '万年青', '金钱树', '鸿运当头', '白掌', '红掌',
  '蝴蝶兰', '长寿花', '蟹爪兰', '绿萝', '豆瓣绿', '铜钱草',
  '太阳花', '三角梅', '茶花', '桂花', '杜鹃', '仙客来',
  '风信子', '郁金香', '百合', '康乃馨', '满天星'
];

class NLPProcessor {
  constructor() {
    this.initializeCompromise();
  }
  
  initializeCompromise() {
    nlp.extend((Doc, world) => {
      world.addWords({
        '褐色': 'Adjective',
        '斑点': 'Noun',
        '卷曲': 'Verb',
        '叶片': 'Noun',
        '叶缘': 'Noun',
        '萎蔫': 'Adjective',
        '发黄': 'Adjective',
        '霉斑': 'Noun',
        '白粉': 'Noun',
        '黑腐': 'Noun',
        '绿萝': 'Noun',
        '多肉': 'Noun',
        '仙人掌': 'Noun'
      });
      
      world.addTags({
        PlantDisease: {
          isA: 'Noun'
        },
        PlantSymptom: {
          isA: 'Adjective'
        },
        PlantName: {
          isA: 'Noun'
        }
      });
    });
  }
  
  extractSymptoms(text) {
    if (!text || text.trim() === '') {
      return { 
        symptoms: [], 
        keywords: [], 
        originalText: text,
        detailedSymptoms: [],
        plantName: null,
        nlpAnalysis: null
      };
    }

    console.log('开始NLP分析文本:', text);
    
    const doc = nlp(text);
    const detailedSymptoms = [];
    const allKeywords = [];
    const symptoms = [];
    
    const nlpAnalysis = {
      nouns: doc.nouns().out('array'),
      verbs: doc.verbs().out('array'),
      adjectives: doc.adjectives().out('array'),
      sentences: doc.sentences().out('array'),
      nounPhrases: doc.nouns().json().map(n => n.text)
    };
    
    console.log('NLP分析结果:', nlpAnalysis);
    
    const plantName = this.extractPlantName(text);
    
    const colorSymptoms = this.extractColorSymptomCombinations(text, doc);
    detailedSymptoms.push(...colorSymptoms);
    
    const locationSymptoms = this.extractLocationSymptomCombinations(text, doc);
    detailedSymptoms.push(...locationSymptoms);
    
    const partSymptoms = this.extractPartSymptomCombinations(text, doc);
    detailedSymptoms.push(...partSymptoms);
    
    const simpleSymptoms = this.extractSimpleSymptoms(text);
    simpleSymptoms.forEach(s => {
      if (!detailedSymptoms.some(d => d.text === s)) {
        detailedSymptoms.push({
          text: s,
          type: 'simple',
          symptom: s
        });
      }
    });
    
    const uniqueDetailedSymptoms = this.removeDuplicateSymptoms(detailedSymptoms);
    
    uniqueDetailedSymptoms.forEach(ds => {
      if (!symptoms.includes(ds.text)) {
        symptoms.push(ds.text);
      }
      if (!allKeywords.includes(ds.text)) {
        allKeywords.push(ds.text);
      }
    });
    
    simpleSymptoms.forEach(s => {
      if (!allKeywords.includes(s)) {
        allKeywords.push(s);
      }
    });
    
    console.log('提取的详细症状:', uniqueDetailedSymptoms);
    console.log('最终症状列表:', symptoms);
    
    return {
      symptoms: symptoms,
      keywords: allKeywords,
      detailedSymptoms: uniqueDetailedSymptoms,
      plantName: plantName,
      originalText: text,
      nlpAnalysis: nlpAnalysis
    };
  }
  
  extractColorSymptomCombinations(text, doc) {
    const combinations = [];
    const lowerText = text.toLowerCase();
    
    for (const [colorCn, colorVariations] of Object.entries(SYMPTOM_PATTERNS.colors)) {
      for (const colorVar of colorVariations) {
        if (lowerText.includes(colorVar)) {
          for (const [symptomCn, symptomVariations] of Object.entries(SYMPTOM_PATTERNS.symptoms)) {
            for (const symptomVar of symptomVariations) {
              const patterns = [
                `${colorVar}${symptomVar}`,
                `${symptomVar}是${colorVar}的`,
                `${symptomVar}呈${colorVar}`,
                `${colorVar}的${symptomVar}`,
                `有${colorVar}的${symptomVar}`
              ];
              
              for (const pattern of patterns) {
                if (lowerText.includes(pattern)) {
                  const combinedText = `${colorCn}${symptomCn}`;
                  if (!combinations.some(c => c.text === combinedText)) {
                    combinations.push({
                      text: combinedText,
                      type: 'color-symptom',
                      color: colorCn,
                      symptom: symptomCn,
                      matchedPattern: pattern
                    });
                  }
                }
              }
              
              const colorIndex = lowerText.indexOf(colorVar);
              const symptomIndex = lowerText.indexOf(symptomVar);
              
              if (colorIndex !== -1 && symptomIndex !== -1) {
                const distance = Math.abs(colorIndex - symptomIndex);
                if (distance < 20 && distance > 0) {
                  const betweenText = lowerText.substring(
                    Math.min(colorIndex, symptomIndex),
                    Math.max(colorIndex, symptomIndex)
                  );
                  
                  const validConnectors = ['的', '是', '呈', '有', '出现', '长', '长了', ''];
                  const hasValidConnector = validConnectors.some(conn => 
                    betweenText.includes(conn) || betweenText.trim() === ''
                  );
                  
                  if (hasValidConnector) {
                    let combinedText;
                    if (colorIndex < symptomIndex) {
                      combinedText = `${colorCn}${symptomCn}`;
                    } else {
                      combinedText = `${colorCn}${symptomCn}`;
                    }
                    
                    if (!combinations.some(c => c.text === combinedText)) {
                      combinations.push({
                        text: combinedText,
                        type: 'color-symptom-proximity',
                        color: colorCn,
                        symptom: symptomCn,
                        distance: distance
                      });
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
    
    return combinations;
  }
  
  extractLocationSymptomCombinations(text, doc) {
    const combinations = [];
    const lowerText = text.toLowerCase();
    
    for (const [locationCn, locationVariations] of Object.entries(SYMPTOM_PATTERNS.locations)) {
      for (const locationVar of locationVariations) {
        if (lowerText.includes(locationVar)) {
          for (const [symptomCn, symptomVariations] of Object.entries(SYMPTOM_PATTERNS.symptoms)) {
            for (const symptomVar of symptomVariations) {
              const patterns = [
                `${locationVar}${symptomVar}`,
                `${symptomVar}在${locationVar}`,
                `${locationVar}有${symptomVar}`,
                `${locationVar}出现${symptomVar}`,
                `${locationVar}长${symptomVar}`
              ];
              
              for (const pattern of patterns) {
                if (lowerText.includes(pattern)) {
                  const combinedText = `${locationCn}${symptomCn}`;
                  if (!combinations.some(c => c.text === combinedText)) {
                    combinations.push({
                      text: combinedText,
                      type: 'location-symptom',
                      location: locationCn,
                      symptom: symptomCn,
                      matchedPattern: pattern
                    });
                  }
                }
              }
            }
          }
        }
      }
    }
    
    return combinations;
  }
  
  extractPartSymptomCombinations(text, doc) {
    const combinations = [];
    const lowerText = text.toLowerCase();
    
    for (const [partCn, partVariations] of Object.entries(SYMPTOM_PATTERNS.plantParts)) {
      for (const partVar of partVariations) {
        if (lowerText.includes(partVar)) {
          for (const [symptomCn, symptomVariations] of Object.entries(SYMPTOM_PATTERNS.symptoms)) {
            for (const symptomVar of symptomVariations) {
              const patterns = [
                `${partVar}${symptomVar}`,
                `${symptomVar}的${partVar}`,
                `${partVar}有${symptomVar}`,
                `${partVar}出现${symptomVar}`,
                `${partVar}开始${symptomVar}`
              ];
              
              for (const pattern of patterns) {
                if (lowerText.includes(pattern)) {
                  const combinedText = `${partCn}${symptomCn}`;
                  if (!combinations.some(c => c.text === combinedText)) {
                    combinations.push({
                      text: combinedText,
                      type: 'part-symptom',
                      plantPart: partCn,
                      symptom: symptomCn,
                      matchedPattern: pattern
                    });
                  }
                }
              }
            }
          }
        }
      }
    }
    
    return combinations;
  }
  
  extractSimpleSymptoms(text) {
    const symptoms = [];
    const lowerText = text.toLowerCase();
    
    for (const [symptomCn, symptomVariations] of Object.entries(SYMPTOM_PATTERNS.symptoms)) {
      for (const symptomVar of symptomVariations) {
        if (lowerText.includes(symptomVar)) {
          if (!symptoms.includes(symptomCn)) {
            symptoms.push(symptomCn);
          }
          break;
        }
      }
    }
    
    return symptoms;
  }
  
  removeDuplicateSymptoms(symptoms) {
    const seen = new Set();
    const unique = [];
    
    const priority = {
      'color-symptom': 4,
      'color-symptom-proximity': 3,
      'location-symptom': 3,
      'part-symptom': 2,
      'simple': 1
    };
    
    const sorted = [...symptoms].sort((a, b) => {
      return (priority[b.type] || 0) - (priority[a.type] || 0);
    });
    
    for (const symptom of sorted) {
      if (!seen.has(symptom.text)) {
        seen.add(symptom.text);
        unique.push(symptom);
      }
    }
    
    return unique;
  }
  
  extractPlantName(text) {
    const lowerText = text.toLowerCase();
    
    for (const plant of PLANT_NAMES) {
      if (lowerText.includes(plant)) {
        return plant;
      }
    }
    
    return null;
  }
  
  analyzeSentenceStructure(text) {
    const doc = nlp(text);
    const sentences = doc.sentences();
    
    return sentences.json().map(sentence => {
      const sDoc = nlp(sentence.text);
      
      return {
        text: sentence.text,
        nouns: sDoc.nouns().out('array'),
        verbs: sDoc.verbs().out('array'),
        adjectives: sDoc.adjectives().out('array'),
        adverbs: sDoc.adverbs().out('array'),
        prepositions: sDoc.prepositions().out('array'),
        conjunctions: sDoc.conjunctions().out('array'),
        nounPhrases: sDoc.nouns().json().map(n => ({
          text: n.text,
          normal: n.normal,
          plural: n.plural
        })),
        verbPhrases: sDoc.verbs().json().map(v => ({
          text: v.text,
          tense: v.tense,
          negative: v.negative
        }))
      };
    });
  }
  
  extractSeverity(text) {
    const severities = [];
    const lowerText = text.toLowerCase();
    
    for (const [severityCn, severityVariations] of Object.entries(SYMPTOM_PATTERNS.severity)) {
      for (const severityVar of severityVariations) {
        if (lowerText.includes(severityVar)) {
          if (!severities.includes(severityCn)) {
            severities.push(severityCn);
          }
          break;
        }
      }
    }
    
    return severities;
  }
  
  extractAllMetadata(text) {
    const symptomsAnalysis = this.extractSymptoms(text);
    const sentenceAnalysis = this.analyzeSentenceStructure(text);
    const severities = this.extractSeverity(text);
    
    return {
      ...symptomsAnalysis,
      sentenceAnalysis,
      severities,
      timestamp: new Date().toISOString()
    };
  }
  
  generateSearchQuery(symptoms, plantName = null) {
    let query = '';
    
    if (plantName) {
      query += plantName + ' ';
    }
    
    if (symptoms && symptoms.length > 0) {
      query += symptoms.join(' ');
    }
    
    return query.trim();
  }
  
  suggestAdditionalQuestions(currentSymptoms, text) {
    const suggestions = [];
    const doc = nlp(text);
    const mentionedLocations = [];
    const mentionedColors = [];
    
    const lowerText = text.toLowerCase();
    
    for (const [locationCn, locationVariations] of Object.entries(SYMPTOM_PATTERNS.locations)) {
      for (const locationVar of locationVariations) {
        if (lowerText.includes(locationVar)) {
          if (!mentionedLocations.includes(locationCn)) {
            mentionedLocations.push(locationCn);
          }
          break;
        }
      }
    }
    
    for (const [colorCn, colorVariations] of Object.entries(SYMPTOM_PATTERNS.colors)) {
      for (const colorVar of colorVariations) {
        if (lowerText.includes(colorVar)) {
          if (!mentionedColors.includes(colorCn)) {
            mentionedColors.push(colorCn);
          }
          break;
        }
      }
    }
    
    if (mentionedColors.length === 0 && currentSymptoms.some(s => s.includes('斑点') || s.includes('斑'))) {
      suggestions.push({
        question: '斑点是什么颜色的？（褐色、黑色、黄色、白色等）',
        type: 'color',
        context: '斑点颜色'
      });
    }
    
    if (mentionedLocations.length === 0 && currentSymptoms.length > 0) {
      suggestions.push({
        question: '症状出现在叶片的哪个位置？（边缘、中心、背面等）',
        type: 'location',
        context: '发病位置'
      });
    }
    
    const hasSimpleSpot = currentSymptoms.some(s => s === '斑点');
    const hasComplexSpot = currentSymptoms.some(s => 
      s.includes('褐色') || s.includes('黑色') || s.includes('黄色') || s.includes('边缘')
    );
    
    if (hasSimpleSpot && !hasComplexSpot) {
      suggestions.push({
        question: '斑点有什么特征吗？比如颜色、大小、形状？',
        type: 'detail',
        context: '斑点特征'
      });
    }
    
    return suggestions;
  }
}

export const nlpProcessor = new NLPProcessor();
export default NLPProcessor;
