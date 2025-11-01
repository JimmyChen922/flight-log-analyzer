import React, { useState, useEffect } from 'react';
import { Card } from './Card';

const getFormattedDateTime = () => {
    const now = new Date();
    // Adjust for timezone offset to get local time in a format suitable for datetime-local input
    const tzOffset = now.getTimezoneOffset() * 60000; // offset in milliseconds
    const localISOTime = new Date(now.getTime() - tzOffset).toISOString().slice(0, 16);
    return localISOTime;
};

interface RmaInfoProps {
    addActionLog: (message: string) => void;
}

export const RmaInfo: React.FC<RmaInfoProps> = ({ addActionLog }) => {
    const [repairTime, setRepairTime] = useState(getFormattedDateTime());

    useEffect(() => {
        const timer = setInterval(() => setRepairTime(getFormattedDateTime()), 60000);
        return () => clearInterval(timer);
    }, []);

    const handleSaveHtml = () => {
        addActionLog('正在將頁面另存為獨立的 HTML 檔案。');

        // Create a deep clone of the document to avoid manipulating the live DOM
        const clonedHtml = document.documentElement.cloneNode(true) as HTMLElement;

        // Get live values from the original document's form fields
        const rpNumberInput = document.getElementById('rp-number') as HTMLInputElement;
        const modelInput = document.getElementById('repair-model') as HTMLInputElement;
        const notesArea = document.getElementById('notes-area') as HTMLTextAreaElement;

        // Find corresponding elements in the clone and set their state permanently
        const clonedRpNumberInput = clonedHtml.querySelector('#rp-number') as HTMLInputElement;
        if (clonedRpNumberInput && rpNumberInput) {
            clonedRpNumberInput.setAttribute('value', rpNumberInput.value);
        }

        const clonedModelInput = clonedHtml.querySelector('#repair-model') as HTMLInputElement;
        if (clonedModelInput && modelInput) {
            clonedModelInput.setAttribute('value', modelInput.value);
        }

        const clonedNotesArea = clonedHtml.querySelector('#notes-area') as HTMLTextAreaElement;
        if (clonedNotesArea && notesArea) {
            // For textarea, we set its innerHTML to preserve the content
            clonedNotesArea.innerHTML = notesArea.value;
        }

        // Remove all interactive or non-essential elements for a clean static page
        clonedHtml.querySelectorAll('.non-printable').forEach(el => el.remove());

        // Remove all script tags to prevent execution in the saved file, making it static and secure
        clonedHtml.querySelectorAll('script').forEach(el => el.remove());

        // Convert the modified clone to an HTML string
        const htmlString = '<!DOCTYPE html>\n' + clonedHtml.outerHTML;

        // Create a Blob and trigger the download
        const blob = new Blob([htmlString], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `flight-log-analysis-${new Date().toISOString().slice(0, 10)}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <Card>
            <h2 className="text-lg font-semibold border-b border-border pb-2 mb-4 text-text-primary">RMA 資訊</h2>
            <div className="space-y-4">
                <div>
                    <label htmlFor="rp-number" className="block text-sm font-medium text-text-secondary mb-1">RP 單號</label>
                    <input type="text" id="rp-number" className="w-full p-2 bg-bkg border border-border rounded-md focus:ring-2 focus:ring-primary focus:outline-none transition" placeholder="請輸入 RP 單號"/>
                </div>
                <div>
                    <label htmlFor="repair-time" className="block text-sm font-medium text-text-secondary mb-1">檢測時間</label>
                    <input type="datetime-local" id="repair-time" value={repairTime} readOnly className="w-full p-2 bg-bkg border border-border rounded-md text-text-secondary"/>
                </div>
                <div>
                    <label htmlFor="repair-model" className="block text-sm font-medium text-text-secondary mb-1">產品型號</label>
                    <input type="text" id="repair-model" className="w-full p-2 bg-bkg border border-border rounded-md focus:ring-2 focus:ring-primary focus:outline-none transition" placeholder="請輸入產品型號"/>
                </div>
                <button onClick={handleSaveHtml} className="non-printable w-full bg-primary text-white font-bold py-2 px-4 rounded-md hover:bg-primary-hover transition-colors">
                    另存為 HTML 檔案
                </button>
            </div>
        </Card>
    );
};