'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import Image from 'next/image';

interface AnalysisResult {
  original: string;
  enhanced: string;
  detections: Array<{
    face_confidence: number;
    emotions: Record<string, number>;
    age: number;
    gender: string;
    race: Record<string, number>;
  }>;
  analysis: {
    blur_score: number;
    quality_score: number;
    sharpness: number;
    enhancement_applied: string;
  };
}

export default function Home() {
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;

    const file = acceptedFiles[0];
    setUploading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Analysis failed');
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setUploading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp']
    },
    maxFiles: 1,
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900 p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4">
            🔍 Forensic Face Reconstruction AI
          </h1>
          <p className="text-xl text-gray-300">
            Advanced AI-powered tool for analyzing and reconstructing blurred or partial faces
          </p>
          <p className="text-sm text-gray-400 mt-2">
            Using Computer Vision, OpenCV, and DeepFace Technology
          </p>
        </header>

        {!result && (
          <div className="max-w-2xl mx-auto">
            <div
              {...getRootProps()}
              className={`border-4 border-dashed rounded-2xl p-16 text-center cursor-pointer transition-all duration-300 ${
                isDragActive
                  ? 'border-blue-400 bg-blue-900/30'
                  : 'border-gray-600 bg-gray-800/50 hover:border-blue-500 hover:bg-gray-800/70'
              }`}
            >
              <input {...getInputProps()} />
              <div className="space-y-4">
                <div className="text-6xl">📸</div>
                <h3 className="text-2xl font-semibold text-white">
                  {isDragActive ? 'Drop your image here' : 'Upload Face Image'}
                </h3>
                <p className="text-gray-400">
                  Drag & drop an image, or click to select
                </p>
                <p className="text-sm text-gray-500">
                  Supports: JPG, PNG, WEBP
                </p>
              </div>
            </div>

            {uploading && (
              <div className="mt-8 text-center">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
                <p className="mt-4 text-gray-300">Processing image with AI...</p>
              </div>
            )}

            {error && (
              <div className="mt-8 p-6 bg-red-900/50 border border-red-600 rounded-xl">
                <p className="text-red-200">❌ {error}</p>
              </div>
            )}
          </div>
        )}

        {result && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-gray-800/70 backdrop-blur rounded-2xl p-6 border border-gray-700">
                <h3 className="text-xl font-semibold text-white mb-4">📷 Original Image</h3>
                <div className="relative aspect-square rounded-xl overflow-hidden bg-gray-900">
                  <img
                    src={result.original}
                    alt="Original"
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>

              <div className="bg-gray-800/70 backdrop-blur rounded-2xl p-6 border border-gray-700">
                <h3 className="text-xl font-semibold text-white mb-4">✨ Enhanced Image</h3>
                <div className="relative aspect-square rounded-xl overflow-hidden bg-gray-900">
                  <img
                    src={result.enhanced}
                    alt="Enhanced"
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
            </div>

            <div className="bg-gray-800/70 backdrop-blur rounded-2xl p-6 border border-gray-700">
              <h3 className="text-2xl font-semibold text-white mb-6">📊 Analysis Results</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <div className="bg-gray-900/50 p-4 rounded-xl">
                  <div className="text-sm text-gray-400">Blur Score</div>
                  <div className="text-2xl font-bold text-blue-400">
                    {result.analysis.blur_score.toFixed(2)}
                  </div>
                </div>
                <div className="bg-gray-900/50 p-4 rounded-xl">
                  <div className="text-sm text-gray-400">Quality Score</div>
                  <div className="text-2xl font-bold text-green-400">
                    {result.analysis.quality_score.toFixed(2)}
                  </div>
                </div>
                <div className="bg-gray-900/50 p-4 rounded-xl">
                  <div className="text-sm text-gray-400">Sharpness</div>
                  <div className="text-2xl font-bold text-purple-400">
                    {result.analysis.sharpness.toFixed(2)}
                  </div>
                </div>
                <div className="bg-gray-900/50 p-4 rounded-xl">
                  <div className="text-sm text-gray-400">Enhancement</div>
                  <div className="text-sm font-semibold text-yellow-400 mt-2">
                    {result.analysis.enhancement_applied}
                  </div>
                </div>
              </div>

              {result.detections.length > 0 && (
                <div className="space-y-6">
                  <h4 className="text-xl font-semibold text-white">🎭 Face Detection & Analysis</h4>
                  {result.detections.map((detection, idx) => (
                    <div key={idx} className="bg-gray-900/50 p-6 rounded-xl space-y-4">
                      <div className="flex items-center gap-4">
                        <div className="flex-1">
                          <div className="text-sm text-gray-400">Confidence</div>
                          <div className="text-xl font-bold text-green-400">
                            {(detection.face_confidence * 100).toFixed(1)}%
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="text-sm text-gray-400">Age</div>
                          <div className="text-xl font-bold text-blue-400">
                            {detection.age} years
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="text-sm text-gray-400">Gender</div>
                          <div className="text-xl font-bold text-purple-400">
                            {detection.gender}
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="text-sm text-gray-400 mb-2">Emotions</div>
                        <div className="space-y-2">
                          {Object.entries(detection.emotions)
                            .sort(([, a], [, b]) => b - a)
                            .map(([emotion, value]) => (
                              <div key={emotion} className="flex items-center gap-3">
                                <div className="w-24 text-sm text-gray-300 capitalize">{emotion}</div>
                                <div className="flex-1 bg-gray-800 rounded-full h-6 overflow-hidden">
                                  <div
                                    className="bg-gradient-to-r from-blue-500 to-purple-500 h-full flex items-center justify-end px-2"
                                    style={{ width: `${value}%` }}
                                  >
                                    <span className="text-xs font-semibold">{value.toFixed(1)}%</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>

                      <div>
                        <div className="text-sm text-gray-400 mb-2">Ethnicity Distribution</div>
                        <div className="space-y-2">
                          {Object.entries(detection.race)
                            .sort(([, a], [, b]) => b - a)
                            .map(([race, value]) => (
                              <div key={race} className="flex items-center gap-3">
                                <div className="w-24 text-sm text-gray-300 capitalize">{race}</div>
                                <div className="flex-1 bg-gray-800 rounded-full h-6 overflow-hidden">
                                  <div
                                    className="bg-gradient-to-r from-green-500 to-teal-500 h-full flex items-center justify-end px-2"
                                    style={{ width: `${value}%` }}
                                  >
                                    <span className="text-xs font-semibold">{value.toFixed(1)}%</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {result.detections.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                  No faces detected in the image
                </div>
              )}
            </div>

            <div className="text-center">
              <button
                onClick={() => setResult(null)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-8 rounded-xl transition-colors duration-300"
              >
                Analyze Another Image
              </button>
            </div>
          </div>
        )}

        <footer className="mt-16 text-center text-gray-500 text-sm">
          <p>Powered by OpenCV, DeepFace, and Advanced Computer Vision AI</p>
          <p className="mt-2">For Forensic and Research Purposes Only</p>
        </footer>
      </div>
    </div>
  );
}
