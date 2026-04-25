import nlp from 'compromise';

const SYMPTOM_KEYWORDS = {
  '斑点': ['斑点', '斑', '点', '黑点', '褐斑', '白斑', '黄斑'],
  '褐色': ['褐色', '棕色', '咖啡色'],
  '黑色': ['黑色', '黑'],
  '白色': ['白色', '白', '白粉'],
  '黄色': ['黄色', '黄', '发黄'],
  '卷曲': ['卷曲', '卷', '蜷缩', '皱缩'],
  '边缘': ['边缘', '叶缘', '边'],
  '腐烂': ['腐烂', '烂', '腐坏', '溃烂'],
  '枯萎': ['枯萎', '枯', '萎蔫', '蔫', '萎'],
  '变形': ['变形', '畸形', '扭曲', '皱'],
  '粉末': ['粉末', '粉', '粉状'],
  '霉': ['霉', '霉菌', '霉斑'],
  '虫': ['虫', '虫子', '虫害', '蚜虫', '粉虱'],
  '洞': ['洞', '孔洞', '穿孔'],
  '落叶': ['落叶', '掉叶', '叶片脱落'],
  '生长缓慢': ['生长缓慢', '不长', '停止生长'],
  '萎蔫': ['萎蔫', '蔫', '垂下来', '耷拉']
};

const COLOR_KEYWORDS = {
  '褐色': '褐色斑点',
  '棕色': '褐色斑点',
  '黑色': '黑色斑点',
  '白色': '白色粉末',
  '黄色': '黄色叶片'
};

const LOCATION_KEYWORDS = {
  '边缘': '叶缘',
  '中心': '叶中心',
  '背面': '叶背',
  '表面': '叶面'
};

class NLPProcessor {
  extractSymptoms(text) {
    if (!text || text.trim() === '') {
      return { symptoms: [], keywords: [], originalText: text };
    }

    const doc = nlp(text);
    const symptoms = [];
    const keywords = [];
    
    const normalizedText = text.toLowerCase();
    
    for (const [symptom, variations] of Object.entries(SYMPTOM_KEYWORDS)) {
      for (const variation of variations) {
        if (normalizedText.includes(variation)) {
          if (!symptoms.includes(symptom)) {
            symptoms.push(symptom);
          }
          if (!keywords.includes(variation)) {
            keywords.push(variation);
          }
          break;
        }
      }
    }
    
    const colorSymptoms = this.extractColorContext(text);
    const locationSymptoms = this.extractLocationContext(text);
    
    const combinedSymptoms = [...symptoms];
    
    colorSymptoms.forEach(cs => {
      if (!combinedSymptoms.includes(cs)) {
        combinedSymptoms.push(cs);
      }
    });
    
    locationSymptoms.forEach(ls => {
      if (!combinedSymptoms.includes(ls)) {
        combinedSymptoms.push(ls);
      }
    });
    
    const nouns = doc.nouns().out('array');
    const adjectives = doc.adjectives().out('array');
    const verbs = doc.verbs().out('array');
    
    return {
      symptoms: combinedSymptoms,
      keywords: keywords,
      nouns: nouns,
      adjectives: adjectives,
      verbs: verbs,
      originalText: text,
      colorContext: colorSymptoms,
      locationContext: locationSymptoms
    };
  }
  
  extractColorContext(text) {
    const colorContexts = [];
    const normalizedText = text.toLowerCase();
    
    for (const [color, symptom] of Object.entries(COLOR_KEYWORDS)) {
      if (normalizedText.includes(color)) {
        if (normalizedText.includes('斑点') || normalizedText.includes('斑')) {
          colorContexts.push(`${color}斑点`);
        } else if (normalizedText.includes('粉末') || normalizedText.includes('粉')) {
          colorContexts.push(`${color}粉末`);
        } else {
          colorContexts.push(symptom);
        }
      }
    }
    
    return colorContexts;
  }
  
  extractLocationContext(text) {
    const locationContexts = [];
    const normalizedText = text.toLowerCase();
    
    for (const [location, description] of Object.entries(LOCATION_KEYWORDS)) {
      if (normalizedText.includes(location)) {
        if (normalizedText.includes('卷曲') || normalizedText.includes('卷')) {
          locationContexts.push(`${description}卷曲`);
        } else if (normalizedText.includes('斑点') || normalizedText.includes('斑')) {
          locationContexts.push(`${description}斑点`);
        } else if (normalizedText.includes('腐烂') || normalizedText.includes('烂')) {
          locationContexts.push(`${description}腐烂`);
        } else {
          locationContexts.push(description);
        }
      }
    }
    
    return locationContexts;
  }
  
  analyzePlantName(text) {
    const plantKeywords = [
      '绿萝', '吊兰', '多肉', '仙人掌', '君子兰', '兰花',
      '发财树', '富贵竹', '龟背竹', '芦荟', '文竹', '薄荷',
      '茉莉花', '栀子花', '月季', '玫瑰', '菊花', '牡丹'
    ];
    
    const normalizedText = text.toLowerCase();
    
    for (const plant of plantKeywords) {
      if (normalizedText.includes(plant)) {
        return plant;
      }
    }
    
    return null;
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
}

export const nlpProcessor = new NLPProcessor();
export default NLPProcessor;
