import * as tf from '@tensorflow/tfjs';
import * as mobilenet from '@tensorflow-models/mobilenet';

class ImageClassifier {
  constructor() {
    this.model = null;
    this.customModel = null;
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
      
      await tf.ready();
      console.log('TensorFlow.js 已就绪');
      
      this.model = await mobilenet.load({
        version: 2,
        alpha: 1.0
      });
      
      console.log('正在创建特征提取模型...');
      const layers = this.model.model.layers;
      const globalAveragePoolLayer = layers.find(l => 
        l.name.includes('global_average_pooling2d') || 
        l.name.includes('GlobalAveragePool')
      );
      
      if (globalAveragePoolLayer) {
        this.customModel = tf.model({
          inputs: this.model.model.inputs,
          outputs: globalAveragePoolLayer.output
        });
        console.log('特征提取模型创建成功');
      } else {
        console.log('使用MobileNet原始模型进行特征提取');
      }
      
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
  
  async extractFeatureVector(imageElement) {
    if (!this.isLoaded) {
      const loaded = await this.loadModel();
      if (!loaded) {
        throw new Error('模型加载失败');
      }
    }
    
    try {
      let features;
      
      if (this.customModel) {
        const img = tf.browser.fromPixels(imageElement);
        const resized = tf.image.resizeBilinear(img, [224, 224]);
        const batched = resized.toFloat().expandDims(0);
        const preprocessed = batched.div(127.5).sub(1);
        
        const activation = this.customModel.predict(preprocessed);
        features = activation.dataSync();
        
        img.dispose();
        resized.dispose();
        batched.dispose();
        preprocessed.dispose();
        activation.dispose();
      } else {
        const predictions = await this.model.classify(imageElement);
        features = new Float32Array(1000);
        predictions.forEach((pred, index) => {
          if (index < 1000) {
            features[index] = pred.probability;
          }
        });
      }
      
      return {
        vector: Array.from(features),
        length: features.length,
        mean: features.reduce((a, b) => a + b, 0) / features.length,
        max: Math.max(...features),
        min: Math.min(...features)
      };
    } catch (error) {
      console.error('特征向量提取失败:', error);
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
      console.log('开始处理图像数据...');
      
      const imgElement = document.createElement('img');
      imgElement.src = imageData;
      imgElement.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        imgElement.onload = resolve;
        imgElement.onerror = (e) => {
          console.error('图像加载失败:', e);
          reject(new Error('图像加载失败'));
        };
      });
      
      console.log('图像加载完成，尺寸:', imgElement.width, 'x', imgElement.height);
      
      console.log('正在进行图像分类...');
      const classificationResult = await this.classify(imgElement);
      
      console.log('正在提取特征向量...');
      const featureVector = await this.extractFeatureVector(imgElement);
      
      console.log('特征向量提取完成，维度:', featureVector.length);
      
      const visualFeatures = this.extractVisualFeatures(imgElement);
      
      return {
        ...classificationResult,
        featureVector: featureVector,
        visualFeatures: visualFeatures,
        imageInfo: {
          width: imgElement.width,
          height: imgElement.height
        }
      };
    } catch (error) {
      console.error('图像数据分类失败:', error);
      throw error;
    }
  }
  
  extractVisualFeatures(imgElement) {
    const features = [];
    
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      canvas.width = 100;
      canvas.height = 100;
      
      ctx.drawImage(imgElement, 0, 0, 100, 100);
      
      const imageData = ctx.getImageData(0, 0, 100, 100);
      const data = imageData.data;
      
      let r = 0, g = 0, b = 0, total = 0;
      let brightPixels = 0, darkPixels = 0;
      
      for (let i = 0; i < data.length; i += 4) {
        const red = data[i];
        const green = data[i + 1];
        const blue = data[i + 2];
        const alpha = data[i + 3];
        
        if (alpha > 128) {
          r += red;
          g += green;
          b += blue;
          total++;
          
          const brightness = (red + green + blue) / 3;
          if (brightness > 200) brightPixels++;
          if (brightness < 50) darkPixels++;
        }
      }
      
      if (total > 0) {
        const avgR = r / total;
        const avgG = g / total;
        const avgB = b / total;
        
        if (avgG > avgR && avgG > avgB) {
          features.push('绿色');
        }
        if (avgR > avgG && avgR > avgB && avgR > 150) {
          features.push('褐色');
        }
        if (avgR < 100 && avgG < 100 && avgB < 100) {
          features.push('暗色区域');
        }
        
        const brightness = (avgR + avgG + avgB) / 3;
        if (brightness > 200) {
          features.push('亮色区域');
        }
      }
      
      let edgePixels = 0;
      for (let y = 1; y < 99; y++) {
        for (let x = 1; x < 99; x++) {
          const idx = (y * 100 + x) * 4;
          const rightIdx = (y * 100 + x + 1) * 4;
          const bottomIdx = ((y + 1) * 100 + x) * 4;
          
          const current = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
          const right = (data[rightIdx] + data[rightIdx + 1] + data[rightIdx + 2]) / 3;
          const bottom = (data[bottomIdx] + data[bottomIdx + 1] + data[bottomIdx + 2]) / 3;
          
          if (Math.abs(current - right) > 30 || Math.abs(current - bottom) > 30) {
            edgePixels++;
          }
        }
      }
      
      const edgeRatio = edgePixels / (100 * 100);
      if (edgeRatio > 0.15) {
        features.push('纹理丰富');
      }
      if (edgeRatio < 0.05) {
        features.push('纹理平滑');
      }
      
    } catch (error) {
      console.error('视觉特征提取失败:', error);
    }
    
    return features;
  }
  
  processPredictions(predictions) {
    const plantRelatedClasses = [
      'leaf', 'flower', 'plant', 'tree', 'herb', 'fern', 'moss',
      'rose', 'sunflower', 'daisy', 'lily', 'tulip', 'orchid',
      'cactus', 'succulent', 'fern', 'palm', 'bamboo', 'ivy'
    ];
    
    const diseaseRelatedClasses = [
      'spot', 'mold', 'mildew', 'rot', 'wilt', 'blight', 'rust',
      'fungus', 'infection', 'lesion'
    ];
    
    const processed = predictions.map(pred => {
      const className = pred.className.toLowerCase();
      
      const isPlantRelated = plantRelatedClasses.some(cls => 
        className.includes(cls)
      );
      
      const isDiseaseRelated = diseaseRelatedClasses.some(cls =>
        className.includes(cls)
      );
      
      return {
        ...pred,
        isPlantRelated,
        isDiseaseRelated,
        confidence: pred.probability,
        className: pred.className
      };
    });
    
    const plantPredictions = processed.filter(p => p.isPlantRelated);
    const diseasePredictions = processed.filter(p => p.isDiseaseRelated);
    const otherPredictions = processed.filter(p => !p.isPlantRelated && !p.isDiseaseRelated);
    
    const features = this.extractFeatures(processed);
    
    return {
      raw: predictions,
      processed: processed,
      plantRelated: plantPredictions,
      diseaseRelated: diseasePredictions,
      other: otherPredictions,
      topClass: processed[0]?.className || 'unknown',
      topConfidence: processed[0]?.probability || 0,
      features: features,
      hasPlantContent: plantPredictions.length > 0,
      hasDiseaseIndicators: diseasePredictions.length > 0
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
      'dry': '干燥',
      'blight': '枯萎病',
      'rust': '锈病',
      'fungus': '真菌'
    };
    
    const conditionKeywords = {
      'healthy': '健康',
      'fresh': '新鲜',
      'damaged': '受损',
      'diseased': '染病',
      'decaying': '腐烂'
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
      
      for (const [en, cn] of Object.entries(conditionKeywords)) {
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
      if (topClass.includes('flower') || topClass.includes('bloom') || topClass.includes('petal')) {
        if (!features.includes('花朵')) features.push('花朵');
      }
      if (topClass.includes('plant') || topClass.includes('houseplant')) {
        if (!features.includes('植物')) features.push('植物');
      }
      if (topClass.includes('tree')) {
        if (!features.includes('树木')) features.push('树木');
      }
    }
    
    const highConfidencePredictions = processed.filter(p => p.probability > 0.3);
    highConfidencePredictions.forEach(pred => {
      if (pred.isDiseaseRelated && !features.includes('病害迹象')) {
        features.push('病害迹象');
      }
    });
    
    return features;
  }
  
  getLeafHealthIndicators(features) {
    const unhealthyIndicators = [
      '褐色斑点', '黑色斑点', '黄色', '霉菌', '霉病',
      '腐烂', '枯萎', '卷曲', '干燥', '锈病', '真菌',
      '枯萎病', '染病', '受损', '病害迹象'
    ];
    
    const healthyIndicators = [
      '绿色', '叶片', '植物', '健康', '新鲜'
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
      healthRatio: healthyScore / Math.max(1, healthyScore + unhealthyScore),
      confidence: features.length > 0 ? Math.min(1, unhealthyScore / Math.max(1, features.length)) : 0
    };
  }
  
  async warmupModel() {
    if (!this.isLoaded) {
      await this.loadModel();
    }
    
    try {
      const dummyCanvas = document.createElement('canvas');
      dummyCanvas.width = 224;
      dummyCanvas.height = 224;
      const ctx = dummyCanvas.getContext('2d');
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(0, 0, 224, 224);
      
      const dummyData = dummyCanvas.toDataURL();
      await this.classifyFromImageData(dummyData);
      
      console.log('模型预热完成');
      return true;
    } catch (error) {
      console.warn('模型预热失败:', error);
      return false;
    }
  }
}

export const imageClassifier = new ImageClassifier();
export default ImageClassifier;
