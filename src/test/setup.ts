import '@testing-library/jest-dom/vitest'
import { configure } from '@testing-library/react'

// Pages are loaded when they are opened, which takes longer the first time.
configure({ asyncUtilTimeout: 5000 })

// jsdom has neither modal dialogs nor scrolling, and no addresses for data in memory.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true
}
window.scrollTo = () => {}
URL.createObjectURL = () => 'blob:test'
URL.revokeObjectURL = () => {}
