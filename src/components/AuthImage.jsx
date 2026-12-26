import React, { useEffect, useState } from 'react';
import { ImageOff, Loader2 } from 'lucide-react';
import { fetchAuthBlobUrl } from '../api/client';

export default function AuthImage({ src, alt = 'Attached photo', className = 'max-h-80 w-full rounded-lg object-cover' }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!src) return undefined;
    let active = true;
    let objectUrl = '';
    setError(false);
    setUrl('');

    fetchAuthBlobUrl(src)
      .then((created) => {
        if (!active) {
          URL.revokeObjectURL(created);
          return;
        }
        objectUrl = created;
        setUrl(created);
      })
      .catch(() => {
        if (active) setError(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  if (!src) return null;
  if (error) {
    return (
      <div className="flex h-40 items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500">
        <ImageOff className="h-4 w-4" /> Unable to load protected image
      </div>
    );
  }
  if (!url) {
    return (
      <div className="flex h-40 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }
  return <img src={url} alt={alt} className={className} />;
}
