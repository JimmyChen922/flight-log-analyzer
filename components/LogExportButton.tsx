import { Card } from "./Card";
import React from 'react';
interface LogExportButtonProps {
    onClick?: () => void;
}

const LogExportButton: React.FC<LogExportButtonProps> = ({ onClick }) => {
    return (
        <Card>
        <h2 className="text-lg font-semibold border-b border-border pb-2 mb-4 text-text-primary">日誌匯出功能</h2>
        <div className="non-printable">
            <button
                onClick={onClick}
                className="w-full font-bold py-2 px-4 rounded-md transition-colors bg-primary text-white hover:bg-primary-dark text-sm"
            >
                匯出為 PDF 文件
            </button>
            <p className="text-xs text-text-secondary mt-2 text-center">
                將包含飛行資訊、數據摘要和圖表分析
            </p>
        </div>
        </Card>
    );
}

export default LogExportButton;