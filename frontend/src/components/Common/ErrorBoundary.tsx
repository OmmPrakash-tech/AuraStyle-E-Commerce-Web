import React from "react";
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <main className="max-w-xl mx-auto p-8 space-y-5">
          <h1 className="text-3xl font-serif">Something went wrong</h1>
          <p>
            Please reload AuraStyle to continue. Your shopping bag is saved on
            this device.
          </p>
          <button
            className="aura-input"
            onClick={() => window.location.reload()}
          >
            Reload store
          </button>
        </main>
      );
    return this.props.children;
  }
}
