export default function examReducer(state, action) {
  switch (action.type) {
    case 'set':
      return { ...state, [action.questionId]: action.optionIndex }
    case 'clear': {
      const next = { ...state }
      delete next[action.questionId]
      return next
    }
    default:
      return state
  }
}
