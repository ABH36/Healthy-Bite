import React from 'react';
import { BOX, Small } from './ui';

const Reports = ({ labels, reports, ai, busy, onOpenLabel, onRejectLabel, onCloseReport }) => (
    <div className="max-w-3xl mx-auto space-y-4">
        {ai && <p className="text-sm text-gray-300">Photo reading: {ai.available ? 'on' : 'off'}. This month ${ai.usd.toFixed(2)} of ${ai.limitUsd.toFixed(2)}, {ai.reads} reads.</p>}
        {labels.length + reports.length === 0 && <p className="text-gray-300 text-center py-16">Nothing is waiting.</p>}

        {labels.map(label => (
            <article key={label._id} className={`${BOX} space-y-3`}>
                <h3 className="font-bold text-white">New product: {label.name}</h3>
                <p className="text-sm text-gray-400">{label.barcode}</p>
                <p className="text-sm text-gray-300 break-words">{label.ingredientsText}</p>
                <div className="flex gap-3">
                    <Small disabled={busy} onClick={() => onOpenLabel(label)}>Check and add</Small>
                    <Small danger disabled={busy} onClick={() => onRejectLabel(label._id)}>Reject</Small>
                </div>
            </article>
        ))}

        {reports.map(report => (
            <article key={report._id} className={`${BOX} space-y-3`}>
                <h3 className="font-bold text-white">{report.issueType}: {report.productName || 'Unknown product'}</h3>
                <p className="text-sm text-gray-400">{report.barcode}</p>
                {report.description && <p className="text-sm text-gray-300 break-words">{report.description}</p>}
                <div className="flex gap-3">
                    <Small disabled={busy} onClick={() => onCloseReport(report._id, 'Resolved')}>Solved</Small>
                    <Small danger disabled={busy} onClick={() => onCloseReport(report._id, 'Rejected')}>Reject</Small>
                </div>
            </article>
        ))}
    </div>
);

export default Reports;
