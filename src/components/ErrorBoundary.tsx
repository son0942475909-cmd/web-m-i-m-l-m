import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Đã xảy ra lỗi không mong muốn.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFBF9] text-[#17221E] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E2E7E4] rounded-xl p-8 space-y-4">
            <p className="text-xs font-medium tracking-wider text-[#9A6F3F]">Vinhomes Mỹ Lâm</p>
            <h1 className="font-display text-3xl font-semibold text-[#12201C]">
              Đã xảy ra sự cố hiển thị
            </h1>
            <p className="text-sm text-[#52605A] leading-relaxed">
              Hệ thống vừa ghi nhận lỗi kết nối hoặc dữ liệu. Bạn có thể tải lại trang để tiếp tục
              làm việc.
            </p>
            <pre className="text-xs bg-[#F3F5F3] border border-[#E2E7E4] rounded-lg p-3 overflow-auto max-h-40 font-mono-tabular text-[#33413B]">
              {this.state.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-white bg-[#0F5143] hover:bg-[#0B3E33] rounded-lg transition-colors"
            >
              Tải lại ứng dụng
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
