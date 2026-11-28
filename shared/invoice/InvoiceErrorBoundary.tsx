import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode; onClose?: () => void }
type State = { error: string | null }

export class InvoiceErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(err: Error): State {
    return { error: err.message || 'Could not render invoice.' }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Invoice]', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ background: '#fff', borderRadius: 12, padding: 24, maxWidth: 480 }}>
          <p style={{ color: '#b91c1c', fontWeight: 600, marginBottom: 8 }}>Invoice could not be shown</p>
          <p style={{ fontSize: 13, color: '#444', marginBottom: 16 }}>{this.state.error}</p>
          {this.props.onClose ? (
            <button type="button" onClick={this.props.onClose} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #ccc', cursor: 'pointer' }}>
              Close
            </button>
          ) : null}
        </div>
      )
    }
    return this.props.children
  }
}