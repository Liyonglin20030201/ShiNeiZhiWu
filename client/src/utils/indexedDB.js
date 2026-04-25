import { openDB } from 'idb';

const DB_NAME = 'PlantDiseaseInspector';
const DB_VERSION = 1;

const STORES = {
  HISTORY: 'history',
  SETTINGS: 'settings',
  CACHE: 'cache'
};

class IndexedDBService {
  constructor() {
    this.db = null;
    this.isInitialized = false;
  }
  
  async initDB() {
    if (this.isInitialized && this.db) {
      return this.db;
    }
    
    try {
      this.db = await openDB(DB_NAME, DB_VERSION, {
        upgrade(db, oldVersion, newVersion, transaction) {
          if (!db.objectStoreNames.contains(STORES.HISTORY)) {
            const historyStore = db.createObjectStore(STORES.HISTORY, { 
              keyPath: 'id',
              autoIncrement: false 
            });
            historyStore.createIndex('created_at', 'created_at', { unique: false });
            historyStore.createIndex('diagnosis_date', 'diagnosis_date', { unique: false });
          }
          
          if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
            db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
          }
          
          if (!db.objectStoreNames.contains(STORES.CACHE)) {
            const cacheStore = db.createObjectStore(STORES.CACHE, { keyPath: 'id' });
            cacheStore.createIndex('expires_at', 'expires_at', { unique: false });
          }
        }
      });
      
      this.isInitialized = true;
      console.log('IndexedDB 初始化成功');
      return this.db;
    } catch (error) {
      console.error('IndexedDB 初始化失败:', error);
      throw error;
    }
  }
  
  async saveHistoryRecord(record) {
    await this.initDB();
    
    const recordWithMetadata = {
      ...record,
      id: record.id || this.generateId(),
      created_at: record.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    try {
      await this.db.put(STORES.HISTORY, recordWithMetadata);
      console.log('历史记录已保存:', recordWithMetadata.id);
      return recordWithMetadata.id;
    } catch (error) {
      console.error('保存历史记录失败:', error);
      throw error;
    }
  }
  
  async getHistoryRecord(id) {
    await this.initDB();
    
    try {
      const record = await this.db.get(STORES.HISTORY, id);
      return record;
    } catch (error) {
      console.error('获取历史记录失败:', error);
      throw error;
    }
  }
  
  async getAllHistory(options = {}) {
    await this.initDB();
    
    const {
      limit = 50,
      offset = 0,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = options;
    
    try {
      const tx = this.db.transaction(STORES.HISTORY, 'readonly');
      const store = tx.store;
      const index = store.index(sortBy);
      
      let records = [];
      let cursor = await index.openCursor(null, sortOrder === 'desc' ? 'prev' : 'next');
      
      let skipCount = 0;
      while (cursor && records.length < limit) {
        if (skipCount < offset) {
          skipCount++;
        } else {
          records.push(cursor.value);
        }
        cursor = await cursor.continue();
      }
      
      return records;
    } catch (error) {
      console.error('获取所有历史记录失败:', error);
      throw error;
    }
  }
  
  async deleteHistoryRecord(id) {
    await this.initDB();
    
    try {
      await this.db.delete(STORES.HISTORY, id);
      console.log('历史记录已删除:', id);
      return true;
    } catch (error) {
      console.error('删除历史记录失败:', error);
      throw error;
    }
  }
  
  async clearAllHistory() {
    await this.initDB();
    
    try {
      await this.db.clear(STORES.HISTORY);
      console.log('所有历史记录已清空');
      return true;
    } catch (error) {
      console.error('清空历史记录失败:', error);
      throw error;
    }
  }
  
  async getHistoryCount() {
    await this.initDB();
    
    try {
      const count = await this.db.count(STORES.HISTORY);
      return count;
    } catch (error) {
      console.error('获取历史记录数量失败:', error);
      throw error;
    }
  }
  
  async searchHistory(keyword, options = {}) {
    await this.initDB();
    
    const { limit = 20 } = options;
    const results = [];
    
    try {
      const tx = this.db.transaction(STORES.HISTORY, 'readonly');
      const store = tx.store;
      let cursor = await store.openCursor(null, 'prev');
      
      const lowerKeyword = keyword.toLowerCase();
      
      while (cursor && results.length < limit) {
        const record = cursor.value;
        
        if (this.matchesKeyword(record, lowerKeyword)) {
          results.push(record);
        }
        
        cursor = await cursor.continue();
      }
      
      return results;
    } catch (error) {
      console.error('搜索历史记录失败:', error);
      throw error;
    }
  }
  
  matchesKeyword(record, keyword) {
    if (record.voiceText && record.voiceText.toLowerCase().includes(keyword)) {
      return true;
    }
    
    if (record.symptoms && record.symptoms.some(s => s.toLowerCase().includes(keyword))) {
      return true;
    }
    
    if (record.diagnosisResults && record.diagnosisResults.topDiseases) {
      for (const disease of record.diagnosisResults.topDiseases) {
        if (disease.name.toLowerCase().includes(keyword)) {
          return true;
        }
      }
    }
    
    if (record.plantName && record.plantName.toLowerCase().includes(keyword)) {
      return true;
    }
    
    return false;
  }
  
  async saveSetting(key, value) {
    await this.initDB();
    
    try {
      await this.db.put(STORES.SETTINGS, {
        key,
        value,
        updated_at: new Date().toISOString()
      });
      return true;
    } catch (error) {
      console.error('保存设置失败:', error);
      throw error;
    }
  }
  
  async getSetting(key, defaultValue = null) {
    await this.initDB();
    
    try {
      const setting = await this.db.get(STORES.SETTINGS, key);
      return setting ? setting.value : defaultValue;
    } catch (error) {
      console.error('获取设置失败:', error);
      return defaultValue;
    }
  }
  
  async saveToCache(id, data, ttlMinutes = 60) {
    await this.initDB();
    
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString();
    
    try {
      await this.db.put(STORES.CACHE, {
        id,
        data,
        expires_at: expiresAt,
        created_at: new Date().toISOString()
      });
      return true;
    } catch (error) {
      console.error('保存到缓存失败:', error);
      throw error;
    }
  }
  
  async getFromCache(id) {
    await this.initDB();
    
    try {
      const cached = await this.db.get(STORES.CACHE, id);
      
      if (!cached) {
        return null;
      }
      
      const now = new Date();
      const expiresAt = new Date(cached.expires_at);
      
      if (now > expiresAt) {
        await this.db.delete(STORES.CACHE, id);
        return null;
      }
      
      return cached.data;
    } catch (error) {
      console.error('从缓存获取失败:', error);
      return null;
    }
  }
  
  async clearExpiredCache() {
    await this.initDB();
    
    try {
      const tx = this.db.transaction(STORES.CACHE, 'readwrite');
      const store = tx.store;
      const index = store.index('expires_at');
      
      const now = new Date().toISOString();
      let cursor = await index.openCursor(IDBKeyRange.upperBound(now));
      
      let deletedCount = 0;
      while (cursor) {
        await cursor.delete();
        deletedCount++;
        cursor = await cursor.continue();
      }
      
      console.log(`已清除 ${deletedCount} 条过期缓存`);
      return deletedCount;
    } catch (error) {
      console.error('清除过期缓存失败:', error);
      throw error;
    }
  }
  
  generateId() {
    return 'rec_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
  
  async exportAllData() {
    await this.initDB();
    
    const history = await this.getAllHistory({ limit: 10000 });
    const settings = [];
    
    const tx = this.db.transaction(STORES.SETTINGS, 'readonly');
    const store = tx.store;
    let cursor = await store.openCursor();
    
    while (cursor) {
      settings.push(cursor.value);
      cursor = await cursor.continue();
    }
    
    return {
      version: DB_VERSION,
      exportTime: new Date().toISOString(),
      history,
      settings
    };
  }
  
  async importData(data) {
    if (!data.history || !Array.isArray(data.history)) {
      throw new Error('无效的导入数据格式');
    }
    
    await this.initDB();
    
    for (const record of data.history) {
      await this.saveHistoryRecord(record);
    }
    
    if (data.settings && Array.isArray(data.settings)) {
      for (const setting of data.settings) {
        await this.saveSetting(setting.key, setting.value);
      }
    }
    
    return {
      importedHistory: data.history.length,
      importedSettings: data.settings?.length || 0
    };
  }
}

export const indexedDBService = new IndexedDBService();
export default IndexedDBService;
