import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import { LogData, FlightInfo, FlightPathPoint, ChartGroup } from '../types';
import { CHART_DEFINITIONS } from '../constants';

// 擴展 jsPDF 類型以支援 autoTable
declare module 'jspdf' {
    interface jsPDF {
        autoTable: (options: any) => jsPDF;
    }
}

export interface ExportData {
    logData: LogData;
    flightInfo: FlightInfo;
    flightPath: FlightPathPoint[] | null;
    activeChartGroups: ChartGroup[];
    fileName: string;
}

// 計算總飛行距離（簡化的地球表面距離計算）
function calculateTotalDistance(flightPath: FlightPathPoint[]): number {
    let totalDistance = 0;
    
    for (let i = 1; i < flightPath.length; i++) {
        const prev = flightPath[i - 1];
        const curr = flightPath[i];
        
        // 使用 Haversine 公式計算兩點間距離
        const R = 6371000; // 地球半徑（公尺）
        const lat1 = prev.lat * Math.PI / 180;
        const lat2 = curr.lat * Math.PI / 180;
        const deltaLat = (curr.lat - prev.lat) * Math.PI / 180;
        const deltaLng = (curr.lng - prev.lng) * Math.PI / 180;
        
        const a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
                  Math.cos(lat1) * Math.cos(lat2) *
                  Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        
        const distance = R * c;
        totalDistance += distance;
    }
    
    return totalDistance;
}

// 捕捉圖表圖像
async function captureChartImages(): Promise<{ canvas: HTMLCanvasElement; title: string }[]> {
    const chartImages: { canvas: HTMLCanvasElement; title: string }[] = [];
    
    // 查找所有圖表卡片 - 使用 Card 組件的 CSS 類別
    const chartCards = document.querySelectorAll('.bg-content.border.border-border.rounded-lg');
    
    for (let i = 0; i < chartCards.length; i++) {
        const chartCard = chartCards[i] as HTMLElement;
        
        // 檢查是否包含圖表 (recharts 組件)
        const hasChart = chartCard.querySelector('.recharts-wrapper');
        if (!hasChart) continue;
        
        const titleElement = chartCard.querySelector('h3');
        const title = titleElement?.textContent || `圖表 ${i + 1}`;
        
        try {
            // 等待圖表完全渲染
            await new Promise(resolve => setTimeout(resolve, 300));
            
            const canvas = await html2canvas(chartCard, {
                backgroundColor: '#ffffff',
                scale: 1.5,
                useCORS: true,
                allowTaint: true,
                width: chartCard.offsetWidth,
                height: chartCard.offsetHeight,
                logging: false,
                onclone: (clonedDoc) => {
                    // 確保克隆的文檔中的圖表樣式正確
                    const clonedElement = clonedDoc.querySelector('.recharts-wrapper');
                    if (clonedElement) {
                        clonedElement.setAttribute('style', 'width: 100%; height: 100%;');
                    }
                }
            });
            
            chartImages.push({ canvas, title });
            console.log(`成功捕捉圖表: ${title}`);
        } catch (error) {
            console.warn(`無法捕捉圖表 "${title}":`, error);
        }
    }
    
    console.log(`總共捕捉了 ${chartImages.length} 個圖表`);
    return chartImages;
}

// 將圖表轉換為 PDF 並下載
export async function exportToPDF(data: ExportData): Promise<void> {
    try {
        const { logData, flightInfo, flightPath, activeChartGroups, fileName } = data;
        
        // 首先捕捉所有圖表圖像
        const chartImages = await captureChartImages();
        
        // 創建 PDF 文件
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const margin = 20;
        let yPosition = margin;

        // 設置中文字體支援
        pdf.setFont('helvetica');
        
        // 標題
        pdf.setFontSize(20);
        pdf.setTextColor(37, 99, 235); // 藍色
        const title = '飛行日誌分析報告';
        const titleWidth = pdf.getTextWidth(title);
        pdf.text(title, (pageWidth - titleWidth) / 2, yPosition);
        yPosition += 15;

        // 檔案資訊
        pdf.setFontSize(12);
        pdf.setTextColor(0, 0, 0);
        pdf.text(`檔案名稱: ${fileName}`, margin, yPosition);
        yPosition += 8;
        pdf.text(`報告生成時間: ${new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })}`, margin, yPosition);
        yPosition += 15;

        // 檢查是否需要新頁面
        const checkNewPage = (requiredHeight: number) => {
            if (yPosition + requiredHeight > pageHeight - margin) {
                pdf.addPage();
                yPosition = margin;
            }
        };

        // 圖表分析 - 插入實際圖表圖像
        checkNewPage(40);
        pdf.setFontSize(16);
        pdf.setTextColor(30, 64, 175);
        pdf.text('圖表分析', margin, yPosition);
        yPosition += 15;

        // 插入捕捉的圖表圖像
        for (const { canvas, title } of chartImages) {
            // 檢查是否需要新頁面（為圖表留出足夠空間）
            const imageHeight = 120; // 約120mm高度
            checkNewPage(imageHeight + 20);
            
            // 添加圖表標題
            pdf.setFontSize(12);
            pdf.setTextColor(30, 58, 138);
            pdf.text(title, margin, yPosition);
            yPosition += 10;
            
            // 計算圖像尺寸以適應頁面寬度
            const availableWidth = pageWidth - (margin * 2);
            const canvasAspectRatio = canvas.height / canvas.width;
            const imageWidth = Math.min(availableWidth, 150); // 最大150mm寬度
            const imageHeightMM = imageWidth * canvasAspectRatio;
            
            // 將 canvas 轉換為圖片並添加到 PDF
            const imgData = canvas.toDataURL('image/png');
            pdf.addImage(imgData, 'PNG', margin, yPosition, imageWidth, imageHeightMM);
            
            yPosition += imageHeightMM + 10; // 圖片高度 + 間距
            
            // 如果接近頁面底部，準備新頁面
            if (yPosition > pageHeight - 40) {
                pdf.addPage();
                yPosition = margin;
            }
        }

        // 如果沒有圖表圖像，則顯示提示信息
        if (chartImages.length === 0) {
            throw new Error('未捕捉到任何圖表圖像，無法生成圖表分析部分的 PDF。');
        }

        // 保存 PDF
        const pdfBlob = pdf.output('blob');
        const url = URL.createObjectURL(pdfBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${fileName.replace(/\.[^/.]+$/, '')}_分析報告.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

    } catch (error) {
        console.error('PDF 匯出錯誤:', error);
        throw error;
    }
}