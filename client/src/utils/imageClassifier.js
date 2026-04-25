import * as tf from '@tensorflow/tfjs';
import * as mobilenet from '@tensorflow-models/mobilenet';

class ImageClassifier {
  constructor() {
    this.model = null;
    this.isLoaded = false;
    this.isLoading = false;
  }
  
  async loadModel() {
    if (this.isLoaded) return true;
    if (this.isLoading) {
      while (this.isLoading) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      return this.isLoaded;
    }
    
    this.isLoading = true;
    
    try {
      console.log('正在加载MobileNet模型...');
      this.model = await mobilenet.load({
        version: 2,
        alpha: 1.0
      });
      this.isLoaded = true;
      console.log('MobileNet模型加载完成');
      return true;
    } catch (error) {
      console.error('模型加载失败:', error);
      return false;
    } finally {
      this.isLoading = false;
    }
  }
  
  async classify(imageElement) {
    if (!this.isLoaded) {
      const loaded = await this.loadModel();
      if (!loaded) {
        throw new Error('模型加载失败');
      }
    }
    
    try {
      const predictions = await this.model.classify(imageElement);
      return this.processPredictions(predictions);
    } catch (error) {
      console.error('图像分类失败:', error);
      throw error;
    }
  }
  
  async classifyFromImageData(imageData) {
    if (!this.isLoaded) {
      const loaded = await this.loadModel();
      if (!loaded) {
        throw new Error('模型加载失败');
      }
    }
    
    try {
      const imgElement = document.createElement('img');
      imgElement.src = imageData;
      
      await new Promise((resolve, reject) => {
        imgElement.onload = resolve;
        imgElement.onerror = reject;
      });
      
      return await this.classify(imgElement);
    } catch (error) {
      console.error('图像数据分类失败:', error);
      throw error;
    }
  }
  
  processPredictions(predictions) {
    const plantRelatedClasses = [
      'leaf', 'flower', 'plant', 'tree', 'herb', 'fern', 'moss',
      'rose', 'sunflower', 'daisy', 'lily', 'tulip', 'orchid',
      'cactus', 'succulent', 'fern', 'palm', 'bamboo', 'ivy'
    ];
    
    const processed = predictions.map(pred => {
      const isPlantRelated = plantRelatedClasses.some(cls => 
        pred.className.toLowerCase().includes(cls)
      );
      
      return {
        ...pred,
        isPlantRelated,
        confidence: pred.probability,
        className: pred.className
      };
    });
    
    const plantPredictions = processed.filter(p => p.isPlantRelated);
    const otherPredictions = processed.filter(p => !p.isPlantRelated);
    
    return {
      raw: predictions,
      processed: processed,
      plantRelated: plantPredictions,
      other: otherPredictions,
      topClass: processed[0]?.className || 'unknown',
      topConfidence: processed[0]?.probability || 0,
      features: this.extractFeatures(processed)
    };
  }
  
  extractFeatures(processed) {
    const features = [];
    
    const colorKeywords = {
      'green': '绿色',
      'yellow': '黄色',
      'brown': '褐色',
      'black': '黑色',
      'white': '白色',
      'red': '红色',
      'purple': '紫色',
      'orange': '橙色'
    };
    
    const textureKeywords = {
      'spot': '斑点',
      'mold': '霉菌',
      'mildew': '霉病',
      'rot': '腐烂',
      'wilt': '枯萎',
      'curl': '卷曲',
      'dry': '干燥'
    };
    
    processed.forEach(pred => {
      const className = pred.className.toLowerCase();
      
      for (const [en, cn] of Object.entries(colorKeywords)) {
        if (className.includes(en) && !features.includes(cn)) {
          features.push(cn);
        }
      }
      
      for (const [en, cn] of Object.entries(textureKeywords)) {
        if (className.includes(en) && !features.includes(cn)) {
          features.push(cn);
        }
      }
    });
    
    if (processed.length > 0) {
      const topClass = processed[0].className.toLowerCase();
      
      if (topClass.includes('leaf') || topClass.includes('leaves')) {
        if (!features.includes('叶片')) features.push('叶片');
      }
      if (topClass.includes('flower') || topClass.includes('bloom')) {
        if (!features.includes('花朵')) features.push('花朵');
      }
      if (topClass.includes('plant')) {
        if (!features.includes('植物')) features.push('植物');
      }
    }
    
    return features;
  }
  
  getLeafHealthIndicators(features) {
    const unhealthyIndicators = [
      '褐色斑点', '黑色斑点', '黄色', '霉菌', '霉病',
      '腐烂', '枯萎', '卷曲', '干燥'
    ];
    
    const healthyIndicators = [
      '绿色', '叶片', '植物'
    ];
    
    let unhealthyScore = 0;
    let healthyScore = 0;
    
    features.forEach(feature => {
      if (unhealthyIndicators.includes(feature)) {
        unhealthyScore += 1;
      }
      if (healthyIndicators.includes(feature)) {
        healthyScore += 1;
      }
    });
    
    return {
      unhealthyScore,
      healthyScore,
      isLikelyUnhealthy: unhealthyScore > 0,
      confidence: features.length > 0 ? Math.min(1, unhealthyScore / Math.max(1, features.length)) : 0
    };
  }
}

export const imageClassifier = new ImageClassifier();
export default ImageClassifier;
