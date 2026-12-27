"""Just enough glTF to read KT's .glb, change her mesh and skeleton, and write it back without touching the rest."""
import json, struct
import numpy as np

CT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
CODE = {np.dtype(v): k for k, v in CT.items()}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


class Glb:
    def __init__(self, path):
        d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]
        self.j = json.loads(d[20:20 + n]); o = 20 + n; m = struct.unpack('<I', d[o:o + 4])[0]; self.b = d[o + 8:o + 8 + m]

    def _raw(self, bv, off, ct, nc, count):
        v = self.j['bufferViews'][bv]; dt = np.dtype(CT[ct]); w = dt.itemsize * nc; st = v.get('byteStride') or w; o = v.get('byteOffset', 0) + off
        if st == w: return np.frombuffer(self.b, dt, count * nc, o).reshape(count, nc).copy()
        s = np.frombuffer(self.b, 'u1', (count - 1) * st + w, o)
        return np.lib.stride_tricks.as_strided(s, (count, w), (st, 1)).copy().view(dt)

    def acc(self, i):
        """An accessor as stored: no unpacking of normalized integers."""
        a = self.j['accessors'][i]; nc = NC[a['type']]; c = a['count']
        r = self._raw(a['bufferView'], a.get('byteOffset', 0), a['componentType'], nc, c) if 'bufferView' in a else np.zeros((c, nc), CT[a['componentType']])
        if 'sparse' in a:
            q = a['sparse']; k = self._raw(q['indices']['bufferView'], q['indices'].get('byteOffset', 0), q['indices']['componentType'], 1, q['count'])[:, 0]
            r[k] = self._raw(q['values']['bufferView'], q['values'].get('byteOffset', 0), a['componentType'], nc, q['count'])
        return r

    def image(self, i):
        v = self.j['bufferViews'][self.j['images'][i]['bufferView']]; o = v.get('byteOffset', 0); return self.b[o:o + v['byteLength']]


class Writer:
    """Collects accessors into one buffer."""
    def __init__(self): self.views, self.accs, self.parts, self.at = [], [], [], 0

    def view(self, data, target=None):
        pad = -self.at % 4; self.parts.append(b'\0' * pad); self.at += pad
        v = {'buffer': 0, 'byteOffset': self.at, 'byteLength': len(data)}
        if target: v['target'] = target
        self.parts.append(data); self.at += len(data); self.views.append(v); return len(self.views) - 1

    def add(self, a, kind, norm=False, target=None, bounds=False):
        a = np.asarray(a); a = a.reshape(len(a), -1); w = a.shape[1] * a.dtype.itemsize; e = {'componentType': CODE[a.dtype], 'count': len(a), 'type': kind}
        if target == 34962 and w % 4:      # vertex data sits on 4-byte steps
            b = np.zeros((len(a), w + -w % 4), 'u1'); b[:, :w] = np.ascontiguousarray(a).view('u1').reshape(len(a), w); e['bufferView'] = self.view(b.tobytes(), target); self.views[-1]['byteStride'] = b.shape[1]
        else: e['bufferView'] = self.view(np.ascontiguousarray(a).tobytes(), target)
        if norm: e['normalized'] = True
        if bounds: e['min'], e['max'] = a.min(0).tolist(), a.max(0).tolist()
        self.accs.append(e); return len(self.accs) - 1

    def sparse(self, a):
        """Morph deltas, storing only the points that move (exact 32-bit values)."""
        a = np.asarray(a, '<f4'); k = np.nonzero(np.abs(a).max(1) > 0)[0]; e = {'componentType': 5126, 'count': len(a), 'type': 'VEC3', 'min': a.min(0).tolist(), 'max': a.max(0).tolist()}
        if len(k):
            t = '<u2' if len(a) < 65536 else '<u4'; e['sparse'] = {'count': len(k), 'indices': {'bufferView': self.view(k.astype(t).tobytes()), 'componentType': 5123 if t == '<u2' else 5125}, 'values': {'bufferView': self.view(a[k].tobytes())}}
        self.accs.append(e); return len(self.accs) - 1

    def save(self, path, j):
        pad = -self.at % 4; self.parts.append(b'\0' * pad); self.at += pad
        j = {**j, 'bufferViews': self.views, 'accessors': self.accs, 'buffers': [{'byteLength': self.at}]}
        t = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4); b = b''.join(self.parts)
        open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(b)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(b), 0x004E4942) + b)
