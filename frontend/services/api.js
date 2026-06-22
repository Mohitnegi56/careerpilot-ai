const API_BASE_URL = 'http://localhost:8000/api';

class ApiService {
  static getSessionId() {
    if (typeof window === 'undefined') return 'server-side';
    let sid = sessionStorage.getItem('cp_session_id');
    if (!sid) {
      sid = 'session_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
      sessionStorage.setItem('cp_session_id', sid);
    }
    return sid;
  }

  static getHeaders() {
    const headers = {
      'Content-Type': 'application/json',
    };
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('cp_token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }
    return headers;
  }

  static async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers = { ...this.getHeaders(), ...options.headers };
    
    const config = {
      ...options,
      headers,
    };

    try {
      const response = await fetch(url, config);
      if (response.status === 401) {
        // Auth expired or invalid
        if (typeof window !== 'undefined') {
          localStorage.removeItem('cp_token');
        }
      }
      
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || 'Something went wrong');
      }
      return data;
    } catch (error) {
      console.warn(`API Error on ${endpoint}:`, error);
      throw error;
    }
  }

  // Auth Methods
  static async register(username, email, password, fullName, phone = '') {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password, full_name: fullName, phone }),
    });
  }

  static async login(username, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    if (data.access_token) {
      localStorage.setItem('cp_token', data.access_token);
    }
    return data;
  }

  static async getMe() {
    return this.request('/auth/me');
  }

  static async logout() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('cp_token');
      sessionStorage.removeItem('cp_session_id');
    }
  }

  static async updatePreferences(role, location, salary) {
    return this.request('/auth/preferences', {
      method: 'PUT',
      body: JSON.stringify({
        preferred_role: role,
        preferred_location: location,
        preferred_salary: salary,
      }),
    });
  }

  // Resume Upload
  static async uploadResume(file) {
    const url = `${API_BASE_URL}/resume/upload`;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('session_id', this.getSessionId());

    const token = localStorage.getItem('cp_token');
    const headers = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || 'Resume upload failed');
    }
    return data;
  }

  // Orchestrator Coordinator Run
  static async runCoordinator(query) {
    return this.request('/coordinator/run', {
      method: 'POST',
      body: JSON.stringify({
        session_id: this.getSessionId(),
        query,
      }),
    });
  }

  // Get Server-Sent Events stream URL
  static getStreamUrl(query) {
    const token = typeof window !== 'undefined' ? localStorage.getItem('cp_token') : '';
    return `${API_BASE_URL}/coordinator/stream?session_id=${this.getSessionId()}&query=${encodeURIComponent(query)}&token=${token}`;
  }

  // GitHub Portfolio Analysis
  static async analyzeGithub(username) {
    return this.request(`/github/analyze?username=${encodeURIComponent(username)}`);
  }

  // Interview Room
  static async startInterview(role, category) {
    return this.request('/interview/start', {
      method: 'POST',
      body: JSON.stringify({
        target_role: role,
        category,
      }),
    });
  }

  static async evaluateAnswer(question, userAnswer, emotions = null) {
    return this.request('/interview/evaluate', {
      method: 'POST',
      body: JSON.stringify({ question, user_answer: userAnswer, emotions }),
    });
  }

  // Learning Roadmap
  static async getRoadmap() {
    return this.request(`/learning/roadmap?session_id=${this.getSessionId()}`);
  }

  // Jobs Matches
  static async getMatchedJobs() {
    return this.request(`/jobs/matched?session_id=${this.getSessionId()}`);
  }

  static async generateCoverLetter(title, company, description) {
    return this.request(`/jobs/cover-letter?session_id=${this.getSessionId()}`, {
      method: 'POST',
      body: JSON.stringify({
        job_title: title,
        company,
        job_description: description,
      }),
    });
  }

  // Career Analytics Dashboard
  static async getAnalytics() {
    return this.request(`/analytics/dashboard?session_id=${this.getSessionId()}`);
  }

  // Clear Session Cache
  static async clearSessionMemory() {
    return this.request(`/memory/clear?session_id=${this.getSessionId()}`, {
      method: 'POST',
    });
  }
}

export default ApiService;
