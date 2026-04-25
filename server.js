const express = require('express');
const cors = require('cors');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const dbPath = path.join(__dirname, 'plant-disease.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('数据库连接失败:', err.message);
  } else {
    console.log('成功连接到SQLite数据库:', dbPath);
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.serialize(() => {
    db.run(`
      CREATE TABLE IF NOT EXISTS diseases (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        symptoms TEXT,
        treatment_steps TEXT,
        animation_path TEXT,
        chemical_ratio TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) {
        console.error('创建diseases表失败:', err);
        return;
      }
      console.log('diseases表已就绪');
      
      db.all('SELECT COUNT(*) as count FROM diseases', (err, rows) => {
        if (err) {
          console.error('查询diseases表失败:', err);
          return;
        }
        
        if (rows[0].count === 0) {
          console.log('正在插入示例病害数据...');
          insertSampleDiseases();
        } else {
          console.log('diseases表已有数据，跳过初始化');
        }
      });
    });

    db.run(`
      CREATE TABLE IF NOT EXISTS feedback (
        id TEXT PRIMARY KEY,
        diagnosis_id TEXT NOT NULL,
        user_input TEXT,
        symptoms TEXT,
        image_features TEXT,
        predicted_diseases TEXT,
        actual_result TEXT,
        effectiveness TEXT,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) {
        console.error('创建feedback表失败:', err);
        return;
      }
      console.log('feedback表已就绪');
    });
  });
}

function insertSampleDiseases() {
  const sampleDiseases = [
    {
      id: 'leaf-spot',
      name: '叶斑病',
      description: '由真菌或细菌引起的叶片斑点病害，常见于室内观叶植物',
      symptoms: JSON.stringify(['褐色斑点', '黑色斑点', '黄色边缘', '叶片坏死', '水渍状斑']),
      treatment_steps: JSON.stringify([
        { 
          step: 1, 
          action: '修剪病叶', 
          description: '使用消毒剪刀剪除所有受感染的叶片，剪口应在健康组织下方2-3厘米处',
          duration: '5分钟',
          tools: ['消毒剪刀', '酒精棉']
        },
        { 
          step: 2, 
          action: '隔离植株', 
          description: '将受感染的植物与其他健康植物隔离，距离至少1米，防止交叉感染',
          duration: '立即执行',
          tools: []
        },
        { 
          step: 3, 
          action: '改善通风', 
          description: '确保植物周围有良好的空气流通，避免高温高湿环境，可使用风扇辅助通风',
          duration: '持续改善',
          tools: ['风扇（可选）']
        },
        { 
          step: 4, 
          action: '药剂喷洒', 
          description: '使用适当的杀菌剂喷洒叶片两面，重点喷洒叶背，每隔7-10天喷洒一次，连续2-3次',
          duration: '10分钟',
          tools: ['喷壶', '手套', '口罩']
        },
        {
          step: 5,
          action: '观察恢复',
          description: '持续观察植物恢复情况，如2周后仍有新病斑出现，更换其他类型杀菌剂',
          duration: '2-4周',
          tools: []
        }
      ]),
      animation_path: '/animations/leaf-spot-treatment.json',
      chemical_ratio: JSON.stringify({
        '代森锰锌可湿性粉剂': {
          ratio: '800倍液',
          dosage: '每10升水加入12.5克药剂',
          interval: '7-10天/次',
          times: '2-3次',
          notes: '均匀喷洒叶片正反面'
        },
        '多菌灵可湿性粉剂': {
          ratio: '1000倍液',
          dosage: '每10升水加入10克药剂',
          interval: '7-10天/次',
          times: '2-3次',
          notes: '可与代森锰锌交替使用'
        },
        '甲基托布津可湿性粉剂': {
          ratio: '1500倍液',
          dosage: '每10升水加入6.7克药剂',
          interval: '10-14天/次',
          times: '2次',
          notes: '内吸性杀菌剂，持效期较长'
        },
        '百菌清可湿性粉剂': {
          ratio: '600倍液',
          dosage: '每10升水加入16.7克药剂',
          interval: '7天/次',
          times: '3次',
          notes: '保护性杀菌剂，发病初期使用效果好'
        }
      })
    },
    {
      id: 'anthracnose',
      name: '炭疽病',
      description: '炭疽菌引起的病害，常见于叶片和茎部，高温高湿环境易暴发',
      symptoms: JSON.stringify(['凹陷斑点', '黑色小点', '病斑轮纹', '叶片卷曲', '褐色边缘', '溃疡状斑']),
      treatment_steps: JSON.stringify([
        { 
          step: 1, 
          action: '剪除病部', 
          description: '彻底剪除所有受感染的叶片和枝条，病枝要剪至健康部位以下，剪下的病残体集中烧毁或深埋',
          duration: '10分钟',
          tools: ['消毒剪刀', '酒精棉', '密封袋']
        },
        { 
          step: 2, 
          action: '清理落叶', 
          description: '清除植物周围的落叶和病残体，减少病原基数，盆土表面可撒一层薄薄的多菌灵药土',
          duration: '5分钟',
          tools: ['镊子', '小铲子']
        },
        { 
          step: 3, 
          action: '调整湿度', 
          description: '减少叶面喷水，避免傍晚浇水，降低环境湿度，保持相对湿度在60%-70%之间',
          duration: '持续调整',
          tools: ['湿度计（可选）']
        },
        { 
          step: 4, 
          action: '药剂防治', 
          description: '使用炭疽病专用药剂进行喷洒，重点喷洒叶片背面和茎部，注意药剂轮换使用避免抗药性',
          duration: '10分钟',
          tools: ['喷壶', '手套', '口罩', '护目镜']
        },
        {
          step: 5,
          action: '增强抗性',
          description: '适当增施磷钾肥，提高植株抗病能力，避免偏施氮肥',
          duration: '持续',
          tools: ['磷钾肥']
        }
      ]),
      animation_path: '/animations/anthracnose-treatment.json',
      chemical_ratio: JSON.stringify({
        '咪鲜胺乳油': {
          ratio: '1500倍液',
          dosage: '每10升水加入6.7毫升药剂',
          interval: '7-10天/次',
          times: '2-3次',
          notes: '内吸性杀菌剂，对炭疽病特效'
        },
        '苯醚甲环唑水分散粒剂': {
          ratio: '2000倍液',
          dosage: '每10升水加入5克药剂',
          interval: '10-14天/次',
          times: '2-3次',
          notes: '广谱杀菌剂，持效期长'
        },
        '嘧菌酯悬浮剂': {
          ratio: '1500倍液',
          dosage: '每10升水加入6.7毫升药剂',
          interval: '10天/次',
          times: '2-3次',
          notes: '保护性+治疗性，叶片吸收好'
        },
        '戊唑醇悬浮剂': {
          ratio: '3000倍液',
          dosage: '每10升水加入3.3毫升药剂',
          interval: '14天/次',
          times: '2次',
          notes: '内吸性强，可传导至植株各部位'
        }
      })
    },
    {
      id: 'powdery-mildew',
      name: '白粉病',
      description: '真菌病害，叶片表面出现白色粉末状物质，春秋季高发',
      symptoms: JSON.stringify(['白色粉末', '叶片扭曲', '生长受阻', '叶片发黄', '新叶皱缩', '花蕾畸形']),
      treatment_steps: JSON.stringify([
        { 
          step: 1, 
          action: '摘除病叶', 
          description: '立即摘除受感染的叶片，特别是叶片背面有白粉的，放入密封袋中处理',
          duration: '5分钟',
          tools: ['消毒剪刀', '密封袋', '手套']
        },
        { 
          step: 2, 
          action: '增加光照', 
          description: '将植物移至光照充足的位置，每天保证6-8小时散射光，避免强光直射',
          duration: '持续',
          tools: []
        },
        { 
          step: 3, 
          action: '改善通风', 
          description: '加强通风，降低湿度，避免植株过密，保持株间空气流通',
          duration: '持续改善',
          tools: ['风扇（可选）']
        },
        { 
          step: 4, 
          action: '药剂喷洒', 
          description: '使用硫磺或专用杀菌剂喷洒，硫磺制剂对白粉病特效，注意喷洒叶片正反面',
          duration: '10分钟',
          tools: ['喷壶', '手套', '口罩']
        },
        {
          step: 5,
          action: '小苏打预防',
          description: '发病初期可用小苏打溶液（1克小苏打+1升水）喷洒，每周1次，连续3次',
          duration: '3周',
          tools: ['喷壶', '小苏打']
        }
      ]),
      animation_path: '/animations/powdery-mildew-treatment.json',
      chemical_ratio: JSON.stringify({
        '硫磺悬浮剂': {
          ratio: '500倍液',
          dosage: '每10升水加入20毫升药剂',
          interval: '7天/次',
          times: '2-3次',
          notes: '对白粉病特效，气温30℃以上慎用'
        },
        '三唑酮可湿性粉剂': {
          ratio: '2000倍液',
          dosage: '每10升水加入5克药剂',
          interval: '10-14天/次',
          times: '2次',
          notes: '内吸性强，注意使用浓度避免药害'
        },
        '戊唑醇悬浮剂': {
          ratio: '3000倍液',
          dosage: '每10升水加入3.3毫升药剂',
          interval: '14天/次',
          times: '2次',
          notes: '广谱杀菌剂，兼治其他病害'
        },
        '乙嘧酚悬浮剂': {
          ratio: '2500倍液',
          dosage: '每10升水加入4毫升药剂',
          interval: '7-10天/次',
          times: '2-3次',
          notes: '白粉病专用药，不易产生抗药性'
        },
        '小苏打溶液': {
          ratio: '1000倍液',
          dosage: '每10升水加入10克小苏打',
          interval: '5-7天/次',
          times: '3次',
          notes: '无公害防治，发病初期使用'
        }
      })
    },
    {
      id: 'root-rot',
      name: '根腐病',
      description: '根部腐烂病害，多由浇水过多、排水不良引起',
      symptoms: JSON.stringify(['叶片萎蔫', '根系发黑', '土壤发臭', '植株倒伏', '茎基软腐', '新叶发黄']),
      treatment_steps: JSON.stringify([
        { 
          step: 1, 
          action: '停止浇水', 
          description: '立即停止浇水，让土壤干燥，可将花盆移至通风良好处加速水分蒸发',
          duration: '3-7天',
          tools: []
        },
        { 
          step: 2, 
          action: '脱盆检查', 
          description: '将植物从盆中取出，检查根系状况，轻轻抖去部分盆土，露出根系',
          duration: '5分钟',
          tools: ['手套', '报纸']
        },
        { 
          step: 3, 
          action: '修剪烂根', 
          description: '用消毒剪刀剪除所有发黑腐烂的根系，直到露出健康的白色或浅黄色组织，剪口用多菌灵消毒',
          duration: '10分钟',
          tools: ['消毒剪刀', '多菌灵粉剂', '酒精棉']
        },
        { 
          step: 4, 
          action: '换土重栽', 
          description: '使用新的消毒土壤重新栽植，花盆也要清洗消毒，选用透气性好的花盆，底部垫好排水层',
          duration: '15分钟',
          tools: ['新盆土', '消毒花盆', '陶粒/碎石', '小铲子']
        },
        {
          step: 5,
          action: '缓苗养护',
          description: '移栽后放在阴凉通风处缓苗，一周内不浇水，一周后浇一次透水，以后见干见湿',
          duration: '2-4周',
          tools: []
        },
        {
          step: 6,
          action: '药剂灌根',
          description: '缓苗后可用恶霉灵或多菌灵溶液灌根，每10天一次，连续2-3次',
          duration: '30天',
          tools: ['喷壶/浇壶', '手套']
        }
      ]),
      animation_path: '/animations/root-rot-treatment.json',
      chemical_ratio: JSON.stringify({
        '恶霉灵水剂': {
          ratio: '1000倍液',
          dosage: '每10升水加入10毫升药剂',
          method: '灌根',
          interval: '10天/次',
          times: '2-3次',
          notes: '根腐病特效药，土壤消毒效果好'
        },
        '多菌灵可湿性粉剂': {
          ratio: '800倍液',
          dosage: '每10升水加入12.5克药剂',
          method: '灌根+喷洒',
          interval: '7-10天/次',
          times: '2-3次',
          notes: '广谱杀菌剂，可灌根也可喷洒'
        },
        '五氯硝基苯粉剂': {
          ratio: '土壤消毒',
          dosage: '每立方米土壤用药4-6克',
          method: '土壤混合',
          interval: '种植前使用',
          times: '1次',
          notes: '土壤消毒剂，种植前与土壤混合'
        },
        '甲霜恶霉灵水剂': {
          ratio: '1500倍液',
          dosage: '每10升水加入6.7毫升药剂',
          method: '灌根',
          interval: '10-14天/次',
          times: '2次',
          notes: '复配制剂，对多种土传病害有效'
        }
      })
    },
    {
      id: 'leaf-curl',
      name: '卷叶病',
      description: '叶片卷曲变形的病害，可能由病毒、虫害或环境因素引起',
      symptoms: JSON.stringify(['叶片卷曲', '边缘卷曲', '叶片皱缩', '生长畸形', '新叶扭曲', '叶色不均']),
      treatment_steps: JSON.stringify([
        { 
          step: 1, 
          action: '检查虫害', 
          description: '检查叶片背面是否有蚜虫、粉虱、蓟马等刺吸式害虫，这些害虫会传播病毒并导致卷叶',
          duration: '5分钟',
          tools: ['放大镜（可选）']
        },
        { 
          step: 2, 
          action: '剪除病叶', 
          description: '剪除严重卷曲和畸形的叶片，特别是有虫害的叶片，减少病原和虫源',
          duration: '5分钟',
          tools: ['消毒剪刀', '密封袋']
        },
        { 
          step: 3, 
          action: '调整环境', 
          description: '检查温度和湿度是否适宜，避免温度过高或过低，保持适宜的空气湿度',
          duration: '持续调整',
          tools: ['温度计', '湿度计']
        },
        { 
          step: 4, 
          action: '防治虫害', 
          description: '如发现虫害，使用杀虫剂喷洒，重点喷洒叶片背面，可使用吡虫啉、阿维菌素等',
          duration: '10分钟',
          tools: ['喷壶', '手套', '口罩']
        },
        {
          step: 5,
          action: '补充营养',
          description: '适当补充微量元素肥料，特别是螯合铁、锌等，可叶面喷施也可根施',
          duration: '2-4周',
          tools: ['微量元素肥', '喷壶']
        },
        {
          step: 6,
          action: '增强树势',
          description: '保持良好的养护管理，适量施肥，增强植株抗病能力',
          duration: '持续',
          tools: ['缓释肥']
        }
      ]),
      animation_path: '/animations/leaf-curl-treatment.json',
      chemical_ratio: JSON.stringify({
        '吡虫啉可湿性粉剂': {
          ratio: '2000倍液',
          dosage: '每10升水加入5克药剂',
          interval: '7-10天/次',
          times: '2次',
          notes: '对蚜虫、粉虱特效，内吸性强'
        },
        '阿维菌素乳油': {
          ratio: '3000倍液',
          dosage: '每10升水加入3.3毫升药剂',
          interval: '7天/次',
          times: '2-3次',
          notes: '广谱杀虫剂，对螨类也有效'
        },
        '噻虫嗪水分散粒剂': {
          ratio: '4000倍液',
          dosage: '每10升水加入2.5克药剂',
          interval: '14-21天/次',
          times: '1-2次',
          notes: '持效期长，可灌根也可喷洒'
        },
        '螯合铁溶液': {
          ratio: '1500倍液',
          dosage: '每10升水加入6.7克螯合铁',
          method: '叶面喷施',
          interval: '7天/次',
          times: '2-3次',
          notes: '补充铁元素，改善缺铁性黄化'
        },
        '磷酸二氢钾': {
          ratio: '1000倍液',
          dosage: '每10升水加入10克磷酸二氢钾',
          method: '叶面喷施',
          interval: '10天/次',
          times: '2-3次',
          notes: '增强植株抗性，促进光合作用'
        }
      })
    },
    {
      id: 'rust-disease',
      name: '锈病',
      description: '真菌病害，叶片出现锈色孢子堆，温暖潮湿环境易发生',
      symptoms: JSON.stringify(['橙色斑点', '红色斑点', '褐色斑点', '粉末状孢子', '叶片黄化', '早落']),
      treatment_steps: JSON.stringify([
        { 
          step: 1, 
          action: '摘除病叶', 
          description: '立即摘除受感染的叶片，放入密封袋中，避免孢子飞散',
          duration: '5分钟',
          tools: ['消毒剪刀', '密封袋', '手套']
        },
        { 
          step: 2, 
          action: '改善通风', 
          description: '加强通风透光，降低环境湿度，避免植株摆放过密',
          duration: '持续改善',
          tools: ['风扇（可选）']
        },
        { 
          step: 3, 
          action: '避免叶面喷水', 
          description: '避免从上方浇水，减少叶片结露时间，浇水时直接浇入盆土',
          duration: '持续',
          tools: ['长嘴浇壶']
        },
        { 
          step: 4, 
          action: '药剂防治', 
          description: '使用三唑类或代森锰锌等杀菌剂喷洒，重点喷洒叶片背面，7-10天一次',
          duration: '10分钟',
          tools: ['喷壶', '手套', '口罩']
        }
      ]),
      animation_path: '/animations/rust-treatment.json',
      chemical_ratio: JSON.stringify({
        '三唑酮可湿性粉剂': {
          ratio: '1500倍液',
          dosage: '每10升水加入6.7克药剂',
          interval: '7-10天/次',
          times: '2-3次',
          notes: '锈病特效药，内吸性强'
        },
        '代森锰锌可湿性粉剂': {
          ratio: '600倍液',
          dosage: '每10升水加入16.7克药剂',
          interval: '7天/次',
          times: '3次',
          notes: '保护性杀菌剂，发病初期使用'
        },
        '戊唑醇悬浮剂': {
          ratio: '3000倍液',
          dosage: '每10升水加入3.3毫升药剂',
          interval: '14天/次',
          times: '2次',
          notes: '广谱杀菌剂，持效期长'
        },
        '丙环唑乳油': {
          ratio: '2500倍液',
          dosage: '每10升水加入4毫升药剂',
          interval: '10-14天/次',
          times: '2次',
          notes: '内吸性强，治疗效果好'
        }
      })
    }
  ];

  const insertStmt = db.prepare(`
    INSERT INTO diseases (id, name, description, symptoms, treatment_steps, animation_path, chemical_ratio)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  
  db.serialize(() => {
    sampleDiseases.forEach(disease => {
      insertStmt.run(
        disease.id,
        disease.name,
        disease.description,
        disease.symptoms,
        disease.treatment_steps,
        disease.animation_path,
        disease.chemical_ratio
      );
    });
    
    insertStmt.finalize((err) => {
      if (err) {
        console.error('插入病害数据失败:', err);
      } else {
        console.log(`成功插入 ${sampleDiseases.length} 条病害数据`);
      }
    });
  });
}

app.get('/api/diseases', (req, res) => {
  db.all('SELECT id, name, description, symptoms FROM diseases', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message, success: false });
      return;
    }
    
    const diseases = rows.map(row => ({
      ...row,
      symptoms: JSON.parse(row.symptoms)
    }));
    
    res.json({
      success: true,
      data: diseases,
      count: diseases.length
    });
  });
});

app.get('/api/diseases/:id', (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT * FROM diseases WHERE id = ?', [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message, success: false });
      return;
    }
    
    if (!row) {
      res.status(404).json({ 
        error: '病害未找到', 
        success: false,
        message: `未找到ID为 ${id} 的病害信息`
      });
      return;
    }
    
    res.json({
      success: true,
      data: {
        id: row.id,
        name: row.name,
        description: row.description,
        symptoms: JSON.parse(row.symptoms),
        treatmentSteps: JSON.parse(row.treatment_steps),
        animationPath: row.animation_path,
        chemicalRatio: JSON.parse(row.chemical_ratio)
      }
    });
  });
});

app.post('/api/treatment/:diseaseId', (req, res) => {
  const { diseaseId } = req.params;
  
  console.log(`[POST] /api/treatment/${diseaseId} - 获取救治方案`);
  
  db.get('SELECT name, treatment_steps, animation_path, chemical_ratio FROM diseases WHERE id = ?', [diseaseId], (err, row) => {
    if (err) {
      console.error('查询救治方案失败:', err);
      res.status(500).json({ 
        error: err.message, 
        success: false 
      });
      return;
    }
    
    if (!row) {
      res.status(404).json({ 
        error: '病害未找到', 
        success: false,
        message: `未找到ID为 ${diseaseId} 的救治方案`
      });
      return;
    }
    
    const treatmentSteps = JSON.parse(row.treatment_steps);
    const chemicalRatio = JSON.parse(row.chemical_ratio);
    
    res.json({
      success: true,
      data: {
        diseaseId: diseaseId,
        diseaseName: row.name,
        treatmentSteps: treatmentSteps,
        animationPath: row.animation_path,
        chemicalRatio: chemicalRatio,
        totalSteps: treatmentSteps.length,
        chemicalsCount: Object.keys(chemicalRatio).length
      },
      retrievedAt: new Date().toISOString()
    });
  });
});

app.get('/api/treatment/:diseaseId', (req, res) => {
  const { diseaseId } = req.params;
  
  console.log(`[GET] /api/treatment/${diseaseId} - 获取救治方案`);
  
  db.get('SELECT name, treatment_steps, animation_path, chemical_ratio FROM diseases WHERE id = ?', [diseaseId], (err, row) => {
    if (err) {
      console.error('查询救治方案失败:', err);
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (!row) {
      res.status(404).json({ error: '病害未找到' });
      return;
    }
    
    res.json({
      treatmentSteps: JSON.parse(row.treatment_steps),
      animationPath: row.animation_path,
      chemicalRatio: JSON.parse(row.chemical_ratio),
      diseaseName: row.name
    });
  });
});

app.post('/api/feedback', (req, res) => {
  const {
    diagnosis_id,
    user_input,
    symptoms,
    image_features,
    predicted_diseases,
    actual_result,
    effectiveness,
    notes
  } = req.body;

  console.log('[POST] /api/feedback - 收到反馈数据');

  if (!diagnosis_id) {
    res.status(400).json({
      success: false,
      error: '缺少必要参数',
      message: 'diagnosis_id 是必填参数'
    });
    return;
  }

  if (!effectiveness) {
    res.status(400).json({
      success: false,
      error: '缺少必要参数',
      message: 'effectiveness 是必填参数'
    });
    return;
  }

  const id = uuidv4();
  const createdAt = new Date().toISOString();
  
  db.run(`
    INSERT INTO feedback (
      id, diagnosis_id, user_input, symptoms, image_features,
      predicted_diseases, actual_result, effectiveness, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    id,
    diagnosis_id,
    user_input || null,
    symptoms ? JSON.stringify(symptoms) : null,
    image_features ? JSON.stringify(image_features) : null,
    predicted_diseases ? JSON.stringify(predicted_diseases) : null,
    actual_result || null,
    effectiveness,
    notes || null,
    createdAt
  ], function(err) {
    if (err) {
      console.error('保存反馈失败:', err);
      res.status(500).json({ 
        error: err.message, 
        success: false 
      });
      return;
    }
    
    console.log(`反馈已保存，ID: ${id}`);
    
    res.json({
      success: true,
      data: {
        id: id,
        diagnosisId: diagnosis_id,
        effectiveness: effectiveness,
        createdAt: createdAt
      },
      message: '反馈提交成功！感谢您的反馈，这将帮助我们改进诊断准确性。'
    });
  });
});

app.get('/api/feedback', (req, res) => {
  const { diagnosis_id, limit = 50, offset = 0 } = req.query;
  
  let query = 'SELECT * FROM feedback';
  const params = [];
  
  if (diagnosis_id) {
    query += ' WHERE diagnosis_id = ?';
    params.push(diagnosis_id);
  }
  
  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));
  
  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message, success: false });
      return;
    }
    
    const feedbacks = rows.map(row => ({
      ...row,
      symptoms: row.symptoms ? JSON.parse(row.symptoms) : null,
      image_features: row.image_features ? JSON.parse(row.image_features) : null,
      predicted_diseases: row.predicted_diseases ? JSON.parse(row.predicted_diseases) : null
    }));
    
    res.json({
      success: true,
      data: feedbacks,
      count: feedbacks.length
    });
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
    message: '室内植物病害巡检助手后端服务运行正常'
  });
});

app.get('/', (req, res) => {
  res.json({
    name: '室内植物病害巡检助手 - 后端API',
    version: '1.0.0',
    endpoints: {
      'GET /api/health': '健康检查',
      'GET /api/diseases': '获取所有病害列表',
      'GET /api/diseases/:id': '获取单种病害详情',
      'GET /api/treatment/:diseaseId': '获取救治方案（GET）',
      'POST /api/treatment/:diseaseId': '获取救治方案（POST）',
      'POST /api/feedback': '提交治疗效果反馈',
      'GET /api/feedback': '获取反馈列表'
    },
    database: 'SQLite',
    port: PORT
  });
});

app.listen(PORT, () => {
  console.log(`========================================`);
  console.log(`🌿 室内植物病害巡检助手后端服务`);
  console.log(`========================================`);
  console.log(`✅ 服务已启动，端口: ${PORT}`);
  console.log(`📡 API地址: http://localhost:${PORT}`);
  console.log(`💾 数据库: ${dbPath}`);
  console.log(`========================================`);
  console.log(`可用API端点:`);
  console.log(`  GET  http://localhost:${PORT}/`);
  console.log(`  GET  http://localhost:${PORT}/api/health`);
  console.log(`  GET  http://localhost:${PORT}/api/diseases`);
  console.log(`  GET  http://localhost:${PORT}/api/diseases/:id`);
  console.log(`  POST http://localhost:${PORT}/api/treatment/:diseaseId`);
  console.log(`  POST http://localhost:${PORT}/api/feedback`);
  console.log(`========================================`);
});

process.on('SIGINT', () => {
  console.log('\n正在关闭服务...');
  db.close((err) => {
    if (err) {
      console.error('关闭数据库失败:', err.message);
    } else {
      console.log('数据库连接已关闭');
    }
    console.log('服务已停止');
    process.exit(0);
  });
});
