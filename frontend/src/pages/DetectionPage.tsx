import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Camera, Upload, CheckCircle, XCircle, Loader, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { detectApi } from '../services/api';
import { DetectionResult } from '../types';
import CisBadge from '../components/CisBadge';

export default function DetectionPage() {
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const onDrop = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;

    setPreview(URL.createObjectURL(file));
    setResult(null);
    setLoading(true);
    try {
      const res = await detectApi.detectFromImage(file);
      setResult(res);
      if (res.violation_detected) {
        toast.success('Violation detected!');
      } else {
        toast('No violation detected', { icon: '✅' });
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Detection failed');
    } finally {
      setLoading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp'] },
    maxFiles: 1,
  });

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold text-white">AI Detection</h1>
        <p className="text-slate-400 text-sm mt-0.5">Upload an image to detect parking violations using YOLOv8</p>
      </div>

      {/* Model status */}
      <div className="card flex items-center gap-3 py-3">
        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-slate-300 text-sm">Model ready · yolov8n-v1.2.0 · 88% mAP@50</span>
      </div>

      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={`card border-2 border-dashed cursor-pointer transition-all duration-200 flex flex-col items-center justify-center min-h-[200px] text-center ${
          isDragActive
            ? 'border-indigo-500 bg-indigo-600/10'
            : 'border-[#1e293b] hover:border-indigo-600/50 hover:bg-[#1e293b]/50'
        }`}
      >
        <input {...getInputProps()} />
        <Upload className={`w-10 h-10 mb-3 ${isDragActive ? 'text-indigo-400' : 'text-slate-500'}`} />
        <p className="text-white font-medium">
          {isDragActive ? 'Drop image here' : 'Drop an image or click to upload'}
        </p>
        <p className="text-slate-500 text-sm mt-1">JPG, PNG, WEBP — max 50MB</p>
      </div>

      {/* Processing */}
      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="card flex items-center gap-3"
          >
            <Loader className="w-5 h-5 text-indigo-400 animate-spin" />
            <span className="text-slate-300">Analyzing image with YOLOv8...</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Preview + result */}
      <AnimatePresence>
        {(preview || result) && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {preview && (
              <div className="card">
                <h3 className="text-white font-semibold text-sm mb-3">Uploaded Image</h3>
                <img
                  src={preview}
                  alt="Uploaded"
                  className="w-full rounded-lg object-cover max-h-64"
                />
              </div>
            )}

            {result && (
              <div className="card space-y-4">
                <div className="flex items-center gap-2">
                  {result.violation_detected ? (
                    <>
                      <XCircle className="w-5 h-5 text-red-400" />
                      <h3 className="text-red-400 font-semibold">Violation Detected</h3>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5 text-emerald-400" />
                      <h3 className="text-emerald-400 font-semibold">No Violation</h3>
                    </>
                  )}
                </div>

                {result.violation_detected && (
                  <div className="space-y-2.5">
                    <Row label="Vehicle Type" value={result.vehicle_type ?? '—'} />
                    <Row label="Plate Number" value={result.vehicle_number ?? '—'} />
                    <Row label="Violation" value={result.violation_type ?? '—'} />
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 text-sm">CIS Score</span>
                      {result.cis_score !== undefined && (
                        <CisBadge score={result.cis_score} category={result.cis_category} />
                      )}
                    </div>
                    <Row
                      label="Confidence"
                      value={`${(result.confidence * 100).toFixed(1)}%`}
                    />
                  </div>
                )}

                <div className="pt-2 border-t border-[#1e293b]">
                  <Row label="Processing Time" value={`${result.processing_time_ms}ms`} />
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-400 text-sm">{label}</span>
      <span className="text-white text-sm font-medium capitalize">{value}</span>
    </div>
  );
}
