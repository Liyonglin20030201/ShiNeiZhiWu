const express = require('express');
const cors = require('cors');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use('/static', express.static(path.join(__dirname, 'public')));

const dbPath = path.join(__dirname, 'database', 'plant-disease.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('数据库连接失败:', err.message);
  } else {
    console.log('成功连接到SQLite数据库');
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
    `);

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
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS history_summary (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        diagnosis_date DATETIME,
        primary_disease TEXT,
        has_image INTEGER DEFAULT 0,
        has_voice INTEGER DEFAULT 0,
        feedback_submitted INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) {
        console.error('创建表失败:', err);
        return;
      }
      
      const sampleDiseases = [
        {
          id: 'leaf-spot',
          name: '叶斑病',
          description: '由真菌或细菌引起的叶片斑点病害',
          symptoms: JSON.stringify(['褐色斑点', '黑色斑点', '黄色边缘', '叶片坏死']),
          treatment_steps: JSON.stringify([
            { step: 1, action: '修剪病叶', description: '使用消毒剪刀剪除所有受感染的叶片' },
            { step: 2, action: '隔离植株', description: '将受感染的植物与其他健康植物隔离' },
            { step: 3, action: '改善通风', description: '确保植物周围有良好的空气流通' },
            { step: 4, action: '药剂喷洒', description: '使用适当的杀菌剂喷洒叶片两面' }
          ]),
          animation_path: '/static/animations/leaf-spot-treatment.json',
          chemical_ratio: JSON.stringify({
            '代森锰锌': '800倍液',
            '多菌灵': '1000倍液',
            '甲基托布津': '1500倍液'
          })
        },
        {
          id: 'anthracnose',
          name: '炭疽病',
          description: '炭疽菌引起的病害，常见于叶片和茎部',
          symptoms: JSON.stringify(['凹陷斑点', '黑色小点', '病斑轮纹', '叶片卷曲', '褐色边缘']),
          treatment_steps: JSON.stringify([
            { step: 1, action: '剪除病部', description: '彻底剪除所有受感染的叶片和枝条' },
            { step: 2, action: '清理落叶', description: '清除植物周围的落叶和病残体' },
            { step: 3, action: '调整湿度', description: '减少叶面喷水，降低环境湿度' },
            { step: 4, action: '药剂防治', description: '使用炭疽病专用药剂进行喷洒' }
          ]),
          animation_path: '/static/animations/anthracnose-treatment.json',
          chemical_ratio: JSON.stringify({
            '咪鲜胺': '1500倍液',
            '苯醚甲环唑': '2000倍液',
            '嘧菌酯': '1500倍液'
          })
        },
        {
          id: 'powdery-mildew',
          name: '白粉病',
          description: '真菌病害，叶片表面出现白色粉末状物质',
          symptoms: JSON.stringify(['白色粉末', '叶片扭曲', '生长受阻', '叶片发黄']),
          treatment_steps: JSON.stringify([
            { step: 1, action: '摘除病叶', description: '立即摘除受感染的叶片' },
            { step: 2, action: '增加光照', description: '将植物移至光照充足的位置' },
            { step: 3, action: '改善通风', description: '加强通风，降低湿度' },
            { step: 4, action: '药剂喷洒', description: '使用硫磺或专用杀菌剂喷洒' }
          ]),
          animation_path: '/static/animations/powdery-mildew-treatment.json',
          chemical_ratio: JSON.stringify({
            '硫磺悬浮剂': '500倍液',
            '三唑酮': '2000倍液',
            '戊唑醇': '3000倍液'
          })
        },
        {
          id: 'root-rot',
          name: '根腐病',
          description: '根部腐烂病害，多由浇水过多引起',
          symptoms: JSON.stringify(['叶片萎蔫', '根系发黑', '土壤发臭', '植株倒伏']),
          treatment_steps: JSON.stringify([
            { step: 1, action: '停止浇水', description: '立即停止浇水，让土壤干燥' },
            { step: 2, action: '脱盆检查', description: '将植物从盆中取出，检查根系' },
            { step: 3, action: '修剪烂根', description: '剪除所有发黑腐烂的根系' },
            { step: 4, action: '换土重栽', description: '使用新的消毒土壤重新栽植' }
          ]),
          animation_path: '/static/animations/root-rot-treatment.json',
          chemical_ratio: JSON.stringify({
            '恶霉灵': '1000倍液',
            '多菌灵': '800倍液',
            '五氯硝基苯': '土壤消毒'
          })
        },
        {
          id: 'leaf-curl',
          name: '卷叶病',
          description: '叶片卷曲变形的病害',
          symptoms: JSON.stringify(['叶片卷曲', '边缘卷曲', '叶片皱缩', '生长畸形']),
          treatment_steps: JSON.stringify([
            { step: 1, action: '检查虫害', description: '检查叶片背面是否有蚜虫或粉虱' },
            { step: 2, action: '剪除病叶', description: '剪除严重卷曲的叶片' },
            { step: 3, action: '调整环境', description: '检查温度和湿度是否适宜' },
            { step: 4, action: '补充营养', description: '适当补充微量元素肥料' }
          ]),
          animation_path: '/static/animations/leaf-curl-treatment.json',
          chemical_ratio: JSON.stringify({
            '吡虫啉': '2000倍液',
            '阿维菌素': '3000倍液',
            '螯合铁': '叶面喷施'
          })
        }
      ];

      db.all('SELECT COUNT(*) as count FROM diseases', (err, rows) => {
        if (err) {
          console.error('查询失败:', err);
          return;
        }
        if (rows[0].count === 0) {
          const insertStmt = db.prepare(`
            INSERT INTO diseases (id, name, description, symptoms, treatment_steps, animation_path, chemical_ratio)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `);
          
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
          
          insertStmt.finalize();
          console.log('示例病害数据已插入');
        }
      });
    });
  });
}

app.get('/api/diseases', (req, res) => {
  db.all('SELECT id, name, description, symptoms FROM diseases', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.get('/api/diseases/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM diseases WHERE id = ?', [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!row) {
      res.status(404).json({ error: '病害未找到' });
      return;
    }
    res.json(row);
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

  const id = uuidv4();
  
  db.run(`
    INSERT INTO feedback (
      id, diagnosis_id, user_input, symptoms, image_features,
      predicted_diseases, actual_result, effectiveness, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    id, diagnosis_id, user_input, JSON.stringify(symptoms),
    JSON.stringify(image_features), JSON.stringify(predicted_diseases),
    actual_result, effectiveness, notes
  ], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ success: true, id });
  });
});

app.get('/api/history', (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const pageSize = parseInt(req.query.pageSize) || 10;
  const offset = (page - 1) * pageSize;

  db.all(`
    SELECT * FROM history_summary
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `, [pageSize, offset], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    db.get('SELECT COUNT(*) as total FROM history_summary', (err, countRow) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      
      res.json({
        data: rows,
        pagination: {
          page,
          pageSize,
          total: countRow.total,
          totalPages: Math.ceil(countRow.total / pageSize)
        }
      });
    });
  });
});

app.post('/api/history', (req, res) => {
  const {
    user_id,
    diagnosis_date,
    primary_disease,
    has_image,
    has_voice
  } = req.body;

  const id = uuidv4();
  
  db.run(`
    INSERT INTO history_summary (
      id, user_id, diagnosis_date, primary_disease, has_image, has_voice
    ) VALUES (?, ?, ?, ?, ?, ?)
  `, [id, user_id || 'anonymous', diagnosis_date, primary_disease, has_image ? 1 : 0, has_voice ? 1 : 0], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ success: true, id });
  });
});

app.get('/api/treatment/:diseaseId', (req, res) => {
  const { diseaseId } = req.params;
  db.get('SELECT treatment_steps, animation_path, chemical_ratio FROM diseases WHERE id = ?', [diseaseId], (err, row) => {
    if (err) {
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
      chemicalRatio: JSON.parse(row.chemical_ratio)
    });
  });
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});

process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error(err.message);
    }
    console.log('数据库连接已关闭');
    process.exit(0);
  });
});
