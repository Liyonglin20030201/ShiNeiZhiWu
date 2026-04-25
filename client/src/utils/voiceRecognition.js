class VoiceRecognitionService {
  constructor() {
    this.recognition = null;
    this.isListening = false;
    this.onResult = null;
    this.onError = null;
    this.onStart = null;
    this.onEnd = null;
    
    this.init();
  }
  
  init() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      console.warn('浏览器不支持Web Speech API');
      return;
    }
    
    this.recognition = new SpeechRecognition();
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'zh-CN';
    
    this.recognition.onstart = () => {
      this.isListening = true;
      if (this.onStart) this.onStart();
    };
    
    this.recognition.onend = () => {
      this.isListening = false;
      if (this.onEnd) this.onEnd();
    };
    
    this.recognition.onerror = (event) => {
      console.error('语音识别错误:', event.error);
      if (this.onError) this.onError(event.error);
    };
    
    this.recognition.onresult = (event) => {
      let interimTranscript = '';
      let finalTranscript = '';
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }
      
      if (this.onResult) {
        this.onResult({
          final: finalTranscript,
          interim: interimTranscript,
          isFinal: !!finalTranscript
        });
      }
    };
  }
  
  start() {
    if (!this.recognition) {
      throw new Error('浏览器不支持语音识别');
    }
    
    if (this.isListening) return;
    
    this.recognition.start();
  }
  
  stop() {
    if (!this.recognition || !this.isListening) return;
    
    this.recognition.stop();
  }
  
  toggle() {
    if (this.isListening) {
      this.stop();
    } else {
      this.start();
    }
  }
  
  isSupported() {
    return !!this.recognition;
  }
}

export const voiceRecognition = new VoiceRecognitionService();
export default VoiceRecognitionService;
