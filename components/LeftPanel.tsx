
import React, { useEffect, useRef } from 'react';
import { ChartGroup, ActionLog, FlightInfo, FlightPathPoint, LogData } from '../types';
import { RmaInfo } from './RmaInfo';
import { LogInfo } from './LogInfo';
import { LogCheckButtons } from './LogCheckButtons';
import { Card } from './Card';
import { FlightPathMap } from './FlightPathMap';
import LogExportButton from './LogExportButton';

interface LeftPanelProps {
    onFileParse: (file: File) => void;
    fileName: string;
    flightInfo: FlightInfo | null;
    flightPath: FlightPathPoint[] | null;
    isLoading: boolean;
    error: string;
    activeChartGroups: ChartGroup[];
    onChartGroupToggle: (group: ChartGroup) => void;
    isSmooth: boolean;
    setIsSmooth: (smooth: boolean) => void;
    toggleTheme: () => void;
    actionLogs: ActionLog[];
    addActionLog: (message: string) => void;
    hasLogData: boolean;
    syncTime: number | null;
    logData: LogData | null;
}

export const LeftPanel: React.FC<LeftPanelProps> = (props) => {
    const { actionLogs, addActionLog, flightPath, hasLogData, syncTime, logData, flightInfo, activeChartGroups, fileName } = props;
    const logContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (logContainerRef.current) {
            logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
        }
    }, [actionLogs]);

    const handleExportToPDF = async () => {
        if (!hasLogData || !logData || !flightInfo) {
            alert('請先上傳並分析日誌檔案。');
            return;
        }

        try {
            addActionLog('開始匯出 PDF 文件...');
            
            // 動態載入匯出模組
            const { exportToPDF } = await import('../services/pdfExporter');
            
            await exportToPDF({
                logData,
                flightInfo,
                flightPath,
                activeChartGroups,
                fileName
            });
            
            addActionLog('PDF 文件匯出成功！');
        } catch (error) {
            console.error('匯出失敗:', error);
            addActionLog(`匯出失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
            alert('匯出失敗，請檢查控制台以獲取詳細錯誤資訊。');
        }
    };

    return (
        <div className="flex flex-col gap-6">
            <RmaInfo addActionLog={addActionLog} />
            <div>
                <LogInfo {...props} />
            </div>
            <div>
                <LogCheckButtons 
                    activeChartGroups={props.activeChartGroups} 
                    onChartGroupToggle={props.onChartGroupToggle}
                    addActionLog={addActionLog}
                    disabled={!props.hasLogData}
                />
            </div>
            <div>
                <LogExportButton 
                    onClick={handleExportToPDF}
                />
            </div>
            
            <div>
                <Card>
                    <h2 className="text-lg font-semibold border-b border-border pb-2 mb-3 text-text-primary">地圖顯示</h2>
                     { hasLogData ? (
                         <FlightPathMap flightPath={flightPath} syncTime={syncTime} />
                    ) : (
                        <div className="flex items-center justify-center h-48 text-text-secondary">
                            請先上傳日誌檔案以顯示飛行軌跡。
                        </div>
                    )}
                </Card>
            </div>
            
            <Card>
                <h2 className="text-lg font-semibold border-b border-border pb-2 mb-3 text-text-primary">筆記</h2>
                <textarea 
                    id="notes-area"
                    className="w-full h-24 p-2 bg-bkg border border-border rounded-md focus:ring-2 focus:ring-primary focus:outline-none transition"
                    placeholder="記錄分析筆記..."
                ></textarea>
                <div id="notes-print-content" className="hidden"></div>
            </Card>

            <div>
                <Card>
                    <h2 className="text-lg font-semibold border-b border-border pb-2 mb-3 text-text-primary">網頁操作日誌</h2>
                    <div ref={logContainerRef} className="text-xs h-24 overflow-y-auto bg-bkg p-2 rounded-md font-mono text-text-secondary">
                        {actionLogs.map((log, i) => (
                            <p key={i}><span className="text-gray-500">{log.time.toLocaleTimeString()}</span>: {log.message}</p>
                        ))}
                    </div>
                </Card>
            </div>
        </div>
    );
};