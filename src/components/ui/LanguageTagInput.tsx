import React, { useState } from "react";
import { X, Plus } from "lucide-react";

interface LanguageTagInputProps {
  value: string[];
  onChange: (languages: string[]) => void;
  suggestions?: string[];
}

export function LanguageTagInput({ 
  value = [], 
  onChange, 
  suggestions = ["English", "Arabic", "Russian"] 
}: LanguageTagInputProps) {
  const [inputValue, setInputValue] = useState("");

  const handleAdd = (lang: string) => {
    const trimmed = lang.trim();
    if (trimmed && !value.includes(trimmed)) {
      onChange([...value, trimmed]);
    }
    setInputValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAdd(inputValue);
    }
  };

  const handleRemove = (langToRemove: string) => {
    onChange(value.filter(lang => lang !== langToRemove));
  };

  return (
    <div className="w-full">
      {/* Selected tags */}
      <div className="flex flex-wrap gap-2 mb-3">
        {value.map((lang) => (
          <div 
            key={lang} 
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e8e8ff] text-[#6161ff] text-xs font-semibold border border-[#6161ff]/20 animate-scaleIn"
          >
            {lang}
            <button 
              type="button" 
              onClick={() => handleRemove(lang)}
              className="hover:bg-[#6161ff]/20 rounded-full p-0.5 transition-colors"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
        {value.length === 0 && (
          <span className="text-sm text-[#a1a1b5] italic">No languages added yet</span>
        )}
      </div>

      {/* Input area */}
      <div className="flex items-center gap-2 mb-3">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type language and press Enter..."
          className="flex-1 rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:ring-2 focus:ring-[#6161ff] focus:outline-none placeholder:text-[#a1a1b5]"
        />
        <button
          type="button"
          onClick={() => handleAdd(inputValue)}
          className="p-2 rounded-lg bg-[#f6f7fb] text-[#676879] hover:bg-[#e8e8ff] hover:text-[#6161ff] transition-colors border border-[#e6e9ef]"
          title="Add Language"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>

      {/* Quick suggestions */}
      <div className="flex flex-wrap items-center gap-2 mt-2">
        <span className="text-xs font-medium text-[#676879]">Suggestions:</span>
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => handleAdd(suggestion)}
            disabled={value.includes(suggestion)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
              value.includes(suggestion)
                ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                : "bg-white text-[#676879] border-[#e6e9ef] hover:border-[#6161ff] hover:text-[#6161ff]"
            }`}
          >
            + {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
