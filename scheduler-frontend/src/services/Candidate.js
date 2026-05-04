import Api from './Api';

const CandidateService = {
  register: async (data) => {
    const res = await Api.post('/auth/register', { ...data, role: 'candidate' });
    return res.data;
  },

  login: async (email, password) => {
    const res = await Api.post('/auth/login', { email, password });
    return res.data;
  },

  getMe: async () => {
    const res = await Api.get('/auth/me');
    return res.data;
  },

  getSchedulesForCandidate: async (email) => {
    const res = await Api.get('/interviews/candidate', { params: { email } });
    return res.data.data || [];
  },
};

export default CandidateService;
