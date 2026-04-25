import React, { useState, useEffect, useCallback } from 'react';
import { Mic, MicOff, Upload, Leaf, History, AlertTriangle, Trash2, Camera, X, ChevronRight, Check, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { voiceRecognition } from './utils/voiceRecognition';
import { nlpProcessor } from './utils/nlpProcessor';
import { imageClassifier } from './utils/imageClassifier';
import { ruleEngine } from './utils/ruleEngine';
import { indexedDBService } from './utils/indexedDB';
import axios from 'axios';

const App = () => {
  const [activeTab, setActiveTab] = useState('inspect');
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState({ final: '', interim: '' });
  const [extractedSymptoms, setExtractedSymptoms] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFeatures, setImageFeatures] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState('');
  const [diagnosisResults, setDiagnosisResults] = useState(null);
  const [selectedDisease, setSelectedDisease] = useState(null);
  const [treatmentInfo, setTreatmentInfo] = useState(null);
  const [historyRecords, setHistoryRecords] = useState([]);
  const [selectedHistory, setSelectedHistory] = useState(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [feedbackData, setFeedbackData] = useState({
    effectiveness: '',
    actualResult: '',
    notes: ''
  });
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [loadingModel, setLoadingModel] = useState(false);

  useEffect(() => {
    const initModel = async () => {
      if (!modelLoaded && !loadingModel) {
        setLoadingModel(true);
        try {
          await imageClassifier.loadModel();
          setModelLoaded(true);
        } catch (error) {
          console.error('模型加载失败:', error);
        } finally {
          setLoadingModel(false);
        }
      }
    };
    initModel();
  }, [modelLoaded, loadingModel]);

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    voiceRecognition.onResult = (result) => {
      setTranscript({
        final: result.final || transcript.final,
        interim: result.interim
      });
      
      if (result.isFinal && result.final) {
        const analysis = nlpProcessor.extractSymptoms(result.final);
        setExtractedSymptoms(prev => [...new Set([...prev, ...analysis.symptoms])]);
      }
    };

    voiceRecognition.onStart = () => setIsRecording(true);
    voiceRecognition.onEnd = () => setIsRecording(false);
    voiceRecognition.onError = (error) => {
      console.error('语音识别错误:', error);
      setIsRecording(false);
    };

    return () => {
      if (voiceRecognition.isListening) {
        voiceRecognition.stop();
      }
    };
  }, [transcript.final]);

  const loadHistory = async () => {
    try {
      const records = await indexedDBService.getAllHistory({ limit: 20 });
      setHistoryRecords(records);
    } catch (error) {
      console.error('加载历史记录失败:', error);
    }
  };

  const toggleRecording = () => {
    if (!voiceRecognition.isSupported()) {
      alert('您的浏览器不支持语音识别功能，请使用Chrome浏览器');
      return;
    }
    voiceRecognition.toggle();
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const removeImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    setImageFeatures([]);
  };

  const runDiagnosis = async () => {
    if (extractedSymptoms.length === 0 && !selectedImage) {
      alert('请先提供语音描述或上传图片');
      return;
    }

    setIsAnalyzing(true);
    setDiagnosisResults(null);
    setTreatmentInfo(null);

    try {
      let features = [];

      if (selectedImage && imagePreview) {
        setAnalysisStep('正在分析图像特征...');
        try {
          const result = await imageClassifier.classifyFromImageData(imagePreview);
          features = result.features;
          setImageFeatures(features);
        } catch (error) {
          console.error('图像分析失败:', error);
        }
      }

      setAnalysisStep('正在进行病害诊断...');
      
      const diagnosis = ruleEngine.diagnose(
        extractedSymptoms,
        features,
        transcript.final ? [transcript.final] : []
      );

      setDiagnosisResults(diagnosis);

      const recordId = await indexedDBService.generateId();
      const record = {
        id: recordId,
        voiceText: transcript.final || '',
        symptoms: extractedSymptoms,
        imageFeatures: features,
        imagePreview: imagePreview,
        diagnosisResults: diagnosis,
        diagnosis_date: new Date().toISOString(),
        created_at: new Date().toISOString()
      };

      await indexedDBService.saveHistoryRecord(record);
      await loadHistory();

      if (diagnosis.topDiseases.length > 0) {
        setSelectedDisease(diagnosis.topDiseases[0]);
        await loadTreatmentInfo(diagnosis.topDiseases[0].id);
      }

    } catch (error) {
      console.error('诊断失败:', error);
      alert('诊断过程中发生错误，请重试');
    } finally {
      setIsAnalyzing(false);
      setAnalysisStep('');
    }
  };

  const loadTreatmentInfo = async (diseaseId) => {
    try {
      const response = await axios.post(`http://localhost:3001/api/treatment/${diseaseId}`, {});
      setTreatmentInfo(response.data.data || response.data);
    } catch (error) {
      console.error('获取治疗信息失败:', error);
      const disease = ruleEngine.getDiseaseInfo(diseaseId);
      if (disease) {
        setTreatmentInfo({
          treatmentSteps: [
            { step: 1, action: '剪除病叶', description: '使用消毒剪刀剪除所有受感染的叶片' },
            { step: 2, action: '隔离植株', description: '将受感染的植物与其他健康植物隔离' },
            { step: 3, action: '改善环境', description: '确保植物周围有良好的通风和光照' },
            { step: 4, action: '观察恢复', description: '持续观察植物恢复情况，必要时使用药剂' }
          ],
          chemicalRatio: {
            '多菌灵': '1000倍液',
            '代森锰锌': '800倍液'
          }
        });
      }
    }
  };

  const selectDisease = async (disease) => {
    setSelectedDisease(disease);
    await loadTreatmentInfo(disease.id);
  };

  const deleteHistoryRecord = async (id, e) => {
    e.stopPropagation();
    if (confirm('确定要删除这条记录吗？')) {
      try {
        await indexedDBService.deleteHistoryRecord(id);
        await loadHistory();
      } catch (error) {
        console.error('删除记录失败:', error);
      }
    }
  };

  const viewHistoryDetail = (record) => {
    setSelectedHistory(record);
    setShowHistoryModal(true);
  };

  const submitFeedback = async () => {
    if (!feedbackData.effectiveness) {
      alert('请选择治疗效果');
      return;
    }

    setIsSubmittingFeedback(true);

    try {
      const feedback = {
        diagnosis_id: selectedHistory?.id || 'local',
        user_input: selectedHistory?.voiceText || transcript.final,
        symptoms: selectedHistory?.symptoms || extractedSymptoms,
        image_features: selectedHistory?.imageFeatures || imageFeatures,
        predicted_diseases: selectedHistory?.diagnosisResults || diagnosisResults,
        actual_result: feedbackData.actualResult,
        effectiveness: feedbackData.effectiveness,
        notes: feedbackData.notes
      };

      await axios.post('http://localhost:3001/api/feedback', feedback);
      
      alert('反馈提交成功！感谢您的反馈。');
      
      setFeedbackData({
        effectiveness: '',
        actualResult: '',
        notes: ''
      });

    } catch (error) {
      console.error('提交反馈失败:', error);
      alert('提交失败，请稍后重试');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const resetInspection = () => {
    setTranscript({ final: '', interim: '' });
    setExtractedSymptoms([]);
    setSelectedImage(null);
    setImagePreview(null);
    setImageFeatures([]);
    setDiagnosisResults(null);
    setSelectedDisease(null);
    setTreatmentInfo(null);
    if (voiceRecognition.isListening) {
      voiceRecognition.stop();
    }
  };

  const getProbabilityLevel = (probability) => {
    if (probability >= 0.7) return 'high';
    if (probability >= 0.4) return 'medium';
    return 'low';
  };

  const getRankClass = (index) => {
    if (index === 0) return 'rank-1';
    if (index === 1) return 'rank-2';
    return 'rank-3';
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>🌿 室内植物病害语音巡检助手</h1>
        <p>通过语音描述或上传图片，智能诊断植物病害</p>
      </header>

      <div className="tabs">
        <button 
          className={`tab ${activeTab === 'inspect' ? 'active' : ''}`}
          onClick={() => setActiveTab('inspect')}
        >
          <Mic size={18} /> 病害巡检
        </button>
        <button 
          className={`tab ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <History size={18} /> 历史记录
        </button>
      </div>

      <div className="main-content">
        <div>
          {activeTab === 'inspect' && (
          <>
            <div className="card">
              <div className="card-header">
                <div className="card-icon">
                  <Mic size={24} />
                </div>
                <h2>语音巡检</h2>
              </div>

              <div className="voice-recording-indicator">
                <button
                  className={`mic-button ${isRecording ? 'recording' : ''}`}
                  onClick={toggleRecording}
                  disabled={!voiceRecognition.isSupported()}
                >
                  {isRecording ? <MicOff size={48} /> : <Mic size={48} />}
                </button>
                <p style={{ color: isRecording ? '#ef4444' : '#6b7280' }}>
                  {isRecording ? '正在聆听...点击停止' : '点击麦克风开始说话'}
                </p>
                {!voiceRecognition.isSupported() && (
                  <p style={{ color: '#ef4444', fontSize: '0.875rem' }}>
                    您的浏览器不支持语音识别，请使用Chrome浏览器
                  </p>
                )}
              </div>

              {(transcript.final || transcript.interim) && (
                <div className="transcript-display">
                  {transcript.final && (
                    <p className="transcript-text">{transcript.final}</p>
                  )}
                  {transcript.interim && (
                    <p className="transcript-interim">{transcript.interim}</p>
                  )}
                </div>
              )}

              {extractedSymptoms.length > 0 && (
                <div className="symptoms-tags">
                  {extractedSymptoms.map((symptom, index) => (
                    <span key={index} className="symptom-tag">
                      <Check size={14} />
                      {symptom}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-icon">
                  <Camera size={24} />
                </div>
                <h2>图像采集</h2>
              </div>

              {!imagePreview ? (
                <label
                  className="image-upload-area"
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                >
                  <Upload size={64} />
                  <p>拖拽图片到这里或点击上传</p>
                  <p style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: 8 }}>
                    支持 JPG、PNG 格式
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden-input"
                  />
                </label>
              ) : (
                <div className="image-preview">
                  <img src={imagePreview} alt="叶片预览" />
                  <button onClick={removeImage}>
                    <X size={16} />
                  </button>
                </div>
              )}

              {imageFeatures.length > 0 && (
                <div className="symptoms-tags" style={{ marginTop: 16 }}>
                  <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>图像特征：</span>
                  {imageFeatures.map((feature, index) => (
                    <span key={index} className="symptom-tag">
                      {feature}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
              <button
                className="btn btn-primary btn-lg"
                onClick={runDiagnosis}
                disabled={isAnalyzing || (extractedSymptoms.length === 0 && !selectedImage)}
                style={{ flex: 1 }}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
                    诊断中...
                  </>
                ) : (
                  <>
                    <AlertTriangle size={20} />
                    开始诊断
                  </>
                )}
              </button>
              <button
                className="btn btn-secondary btn-lg"
                onClick={resetInspection}
                disabled={isAnalyzing}
              >
                重置
              </button>
            </div>

            {isAnalyzing && (
              <div className="card">
                <div className="loading-spinner">
                  <div className="spinner" />
                  <p>{analysisStep}</p>
                </div>
              </div>
            )}

            <AnimatePresence>
              {diagnosisResults && !isAnalyzing && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="card diagnose-section"
                >
                  <div className="card-header">
                    <div className="card-icon">
                      <AlertTriangle size={24} />
                    </div>
                    <h2>诊断结果</h2>
                  </div>

                  <div className="diagnose-results">
                    {diagnosisResults.topDiseases.map((disease, index) => (
                      <div
                        key={disease.id}
                        className={`disease-card ${getRankClass(index)} ${selectedDisease?.id === disease.id ? 'active' : ''}`}
                        onClick={() => selectDisease(disease)}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="disease-header">
                        <span className="disease-name">
                          #{index + 1} {disease.name}
                        </span>
                          <span className={`probability-badge ${getProbabilityLevel(disease.probability)}`}>
                          {disease.probabilityPercent}%
                        </span>
                        </div>
                        <p className="disease-description">{disease.description}</p>
                        {disease.matchedConditions.length > 0 && (
                          <div className="matched-symptoms">
                            {disease.matchedConditions.map((condition, idx) => (
                              <span key={idx} className="matched-symptom">
                                <Check size={12} />
                                {condition}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {treatmentInfo && selectedDisease && (
                    <div className="treatment-panel">
                      <h3 style={{ marginBottom: 16, color: '#1f2937' }}>
                        {selectedDisease.name} - 救治方案
                      </h3>

                      <div className="animation-container">
                        <div className="animation-placeholder">
                          <Leaf size={48} />
                          <p>救治动画演示</p>
                          <p style={{ fontSize: '0.75rem' }}>
                            播放 {selectedDisease.name} 救治步骤动画
                          </p>
                        </div>
                      </div>

                      <div className="treatment-steps" style={{ marginTop: 20 }}>
                        {treatmentInfo.treatmentSteps.map((step, index) => (
                        <motion.div
                          key={step.step}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="treatment-step"
                        >
                          <div className="step-number">{step.step}</div>
                          <div className="step-content">
                            <div className="step-action">{step.action}</div>
                            <div className="step-description">{step.description}</div>
                          </div>
                          <ChevronRight size={20} style={{ color: '#6b7280' }} />
                        </motion.div>
                      ))}
                      </div>

                      {treatmentInfo.chemicalRatio && Object.keys(treatmentInfo.chemicalRatio).length > 0 && (
                        <div className="chemical-ratio">
                          <h4>
                            <AlertTriangle size={16} />
                            化学药剂用量配比
                          </h4>
                          <div className="chemical-list">
                            {Object.entries(treatmentInfo.chemicalRatio).map(([name, ratio]) => (
                              <div key={name} className="chemical-item">
                                <span className="chemical-name">{name}</span>
                                <span className="chemical-ratio-value">{ratio}</span>
                              </div>
                            ))}
                          </div>
                          <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: 12 }}>
                            ⚠️ 请按照说明书使用药剂，注意安全防护
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}

          {activeTab === 'history' && (
            <div className="card">
              <div className="card-header">
                <div className="card-icon">
                  <History size={24} />
                </div>
                <h2>诊断历史</h2>
              </div>

              {historyRecords.length === 0 ? (
                <div className="empty-state">
                  <History size={64} />
                  <p>暂无诊断记录</p>
                  <p style={{ fontSize: '0.875rem', marginTop: 8 }}>
                    开始一次新的病害巡检后，记录将显示在这里
                  </p>
                </div>
              ) : (
                <div className="history-list">
                  {historyRecords.map((record) => (
                  <div
                    key={record.id}
                    className="history-item"
                    onClick={() => viewHistoryDetail(record)}
                  >
                    <div className="history-header">
                      <span className="history-disease">
                        {record.diagnosisResults?.topDiseases?.[0]?.name || '未知病害'}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="history-date">
                          {new Date(record.created_at).toLocaleString('zh-CN')}
                        </span>
                        <button
                          onClick={(e) => deleteHistoryRecord(record.id, e)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            padding: 4,
                            color: '#6b7280'
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                    {record.voiceText && (
                      <p className="history-preview">
                        {record.voiceText.length > 50 
                          ? record.voiceText.substring(0, 50) + '...'
                          : record.voiceText}
                      </p>
                    )}
                    <div className="history-tags">
                      {record.symptoms?.slice(0, 3).map((symptom, idx) => (
                        <span key={idx} className="history-tag">{symptom}</span>
                      ))}
                      {record.imagePreview && (
                        <span className="history-tag">📷 有图片</span>
                      )}
                    </div>
                  </div>
                ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <div className="card">
            <div className="card-header">
              <div className="card-icon">
              <AlertTriangle size={24} />
            </div>
            <h2>常见病害</h2>
          </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {ruleEngine.getAllDiseases().map((disease) => (
              <div
                key={disease.id}
                style={{
                  padding: 12,
                  background: '#f9fafb',
                  borderRadius: 8,
                  cursor: 'pointer'
                }}
              >
                <div style={{ fontWeight: 600, color: '#1f2937', marginBottom: 4 }}>
                  {disease.name}
                </div>
                <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                  {disease.description}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
                  {disease.symptoms.slice(0, 3).map((symptom, idx) => (
                    <span
                      key={idx}
                      style={{
                        fontSize: '0.75rem',
                        padding: '2px 8px',
                        background: 'rgba(102, 126, 234, 0.1)',
                        color: '#667eea',
                        borderRadius: 4
                      }}
                    >
                      {symptom}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

          {activeTab === 'inspect' && diagnosisResults && (
            <div className="card" style={{ marginTop: 20 }}>
              <div className="card-header">
                <div className="card-icon">
                <Check size={24} />
              </div>
              <h2>反馈治疗效果</h2>
            </div>

              <div className="feedback-form">
                <div className="form-group">
                  <label>治疗效果如何？</label>
                  <select
                    value={feedbackData.effectiveness}
                    onChange={(e) => setFeedbackData({ ...feedbackData, effectiveness: e.target.value })}
                  >
                    <option value="">请选择...</option>
                    <option value="excellent">非常有效</option>
                    <option value="good">有效</option>
                    <option value="fair">一般</option>
                    <option value="poor">无效</option>
                    <option value="worsened">病情恶化</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>实际诊断结果（如有）</label>
                  <select
                    value={feedbackData.actualResult}
                    onChange={(e) => setFeedbackData({ ...feedbackData, actualResult: e.target.value })}
                  >
                    <option value="">与诊断一致</option>
                    <option value="leaf-spot">叶斑病</option>
                    <option value="anthracnose">炭疽病</option>
                    <option value="powdery-mildew">白粉病</option>
                    <option value="root-rot">根腐病</option>
                    <option value="leaf-curl">卷叶病</option>
                    <option value="other">其他病害</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>补充说明（可选）</label>
                  <textarea
                    value={feedbackData.notes}
                    onChange={(e) => setFeedbackData({ ...feedbackData, notes: e.target.value })}
                    placeholder="请描述实际治疗情况或其他观察..."
                  />
                </div>

                <button
                  className="btn btn-primary"
                  onClick={submitFeedback}
                  disabled={isSubmittingFeedback || !feedbackData.effectiveness}
                  style={{ width: '100%' }}
                >
                  {isSubmittingFeedback ? (
                    <>
                      <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                      提交中...
                    </>
                  ) : (
                    '提交反馈'
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showHistoryModal && selectedHistory && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowHistoryModal(false)}
          >
            <motion.div
              className="modal-content"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h2>诊断详情</h2>
                <button className="modal-close" onClick={() => setShowHistoryModal(false)}>
                  <X size={24} />
                </button>
              </div>

              <div style={{ marginBottom: 16 }}>
                <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>
                  诊断时间：{new Date(selectedHistory.created_at).toLocaleString('zh-CN')}
                </p>
              </div>

              {selectedHistory.voiceText && (
                <div style={{ marginBottom: 20 }}>
                  <h4 style={{ marginBottom: 8, color: '#1f2937' }}>语音描述</h4>
                  <div style={{ padding: 12, background: '#f9fafb', borderRadius: 8 }}>
                    {selectedHistory.voiceText}
                  </div>
                </div>
              )}

              {selectedHistory.symptoms && selectedHistory.symptoms.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <h4 style={{ marginBottom: 8, color: '#1f2937' }}>提取的症状</h4>
                  <div className="symptoms-tags">
                    {selectedHistory.symptoms.map((symptom, idx) => (
                      <span key={idx} className="symptom-tag">{symptom}</span>
                    ))}
                  </div>
                </div>
              )}

              {selectedHistory.imagePreview && (
                <div style={{ marginBottom: 20 }}>
                  <h4 style={{ marginBottom: 8, color: '#1f2937' }}>上传图片</h4>
                  <img
                    src={selectedHistory.imagePreview}
                    alt="历史图片"
                    style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8 }}
                  />
                </div>
              )}

              {selectedHistory.diagnosisResults?.topDiseases && (
                <div>
                  <h4 style={{ marginBottom: 12, color: '#1f2937' }}>诊断结果</h4>
                  <div className="diagnose-results">
                    {selectedHistory.diagnosisResults.topDiseases.map((disease, index) => (
                    <div key={disease.id} className={`disease-card ${getRankClass(index)}`}>
                      <div className="disease-header">
                      <span className="disease-name">
                        #{index + 1} {disease.name}
                      </span>
                      <span className={`probability-badge ${getProbabilityLevel(disease.probability)}`}>
                        {disease.probabilityPercent}%
                      </span>
                      </div>
                      <p className="disease-description">{disease.description}</p>
                    </div>
                  ))}
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
