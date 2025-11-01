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
                匯出日誌
            </button>
        </div>
        </Card>
    );
}

export default LogExportButton;