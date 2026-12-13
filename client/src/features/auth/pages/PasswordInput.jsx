import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function PasswordInput({ label = 'password', ...props }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return <div style={{ position: 'relative' }}>
    <input {...props} type={visible ? 'text' : 'password'} style={{ paddingRight: 48 }} />
    <button type="button" aria-label={(visible ? 'Hide ' : 'Show ') + label} aria-controls={props.id}
      onClick={() => setVisible(v => !v)}
      style={{ position:'absolute', inset:'0 0 0 auto', width:44, display:'grid', placeItems:'center',
        color:'var(--ink-2)', background:'transparent', border:0, cursor:'pointer' }}>
      <Icon size={19} aria-hidden="true" />
    </button>
  </div>;
}
