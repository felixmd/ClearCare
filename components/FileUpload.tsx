import React, { useCallback } from 'react';
import { Upload, FileImage } from 'lucide-react';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  isLoading: boolean;
}

const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect, isLoading }) => {
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        onFileSelect(e.dataTransfer.files[0]);
      }
    },
    [onFileSelect]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 ${
        isLoading ? 'opacity-50 cursor-not-allowed border-gray-300' : 'border-teal-300 hover:border-teal-500 hover:bg-teal-50'
      }`}
    >
      <input
        type="file"
        accept="image/*"
        onChange={handleChange}
        disabled={isLoading}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
      <div className="flex flex-col items-center justify-center space-y-4">
        <div className="p-4 bg-teal-100 rounded-full text-teal-600">
          {isLoading ? (
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
          ) : (
            <Upload size={32} />
          )}
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-700">
            {isLoading ? "Analyzing Document..." : "Upload Discharge Summary"}
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Take a photo or upload an image of your hospital papers.
          </p>
        </div>
        {!isLoading && (
          <div className="flex gap-2 text-xs text-gray-400 bg-white px-3 py-1 rounded-full border">
            <FileImage size={14} />
            <span>Supports JPG, PNG</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUpload;