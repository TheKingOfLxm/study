import api from './request'

/**
 * AI服务API
 */
export const aiAPI = {
  /**
   * 智能出题 - 数学
   */
  generateMathQuestions(options) {
    return api.post('/ai/questions/math', options)
  },

  /**
   * 智能出题 - 语文
   */
  generateChineseQuestions(options) {
    return api.post('/ai/questions/chinese', options)
  },

  /**
   * 智能出题 - 英语
   */
  generateEnglishQuestions(options) {
    return api.post('/ai/questions/english', options)
  },

  /**
   * 宠物AI对话
   */
  chatWithPet(message, pet, userData) {
    return api.post('/ai/pet/chat', {
      message,
      pet,
      ...userData
    })
  },

  /**
   * AI作业批改
   */
  gradeHomework(subject, question, studentAnswer, correctAnswer) {
    return api.post('/ai/homework/grade', {
      subject,
      question,
      studentAnswer,
      correctAnswer
    })
  },

  /**
   * 生成学习报告
   */
  generateReport(studyData) {
    return api.post('/ai/report/generate', studyData)
  }
}

export default aiAPI
