#!/usr/bin/env python3
"""Stamp and check public/figures against tools/figures-manifest.txt.

The figure maps had a manifest from the start, so a swapped map stopped the
loader. The images themselves had none, so any agent could overwrite a figure
another agent had cut and nothing noticed: the same path, different bytes, and
the site keeps serving whatever was committed last.

    stamp_figures.py                 report only, change nothing
    stamp_figures.py --add           add files that are not listed yet
    stamp_figures.py --update NAME.. accept new bytes for the named files
                                     (a deliberate re-cut; say so in the commit)

A check that fails stops the load. A re-cut is not a failure, it is a decision,
so it has to be named.
"""
import argparse, hashlib, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST = os.path.join(ROOT, 'tools', 'figures-manifest.txt')
FIGDIR = os.path.join(ROOT, 'public', 'figures')

def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()

def read_manifest(path=MANIFEST):
    out = {}
    if not os.path.exists(path):
        return out
    for line in open(path, encoding='utf-8'):
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        parts = line.split(None, 1)
        if len(parts) != 2:
            raise SystemExit(f'bad manifest line: {line!r}')
        out[parts[1].strip()] = parts[0]
    return out

def write_manifest(entries):
    lines = ['# sha256  path  -- stamped by tools/stamp_figures.py',
             '# a figure that changes without being named here stops the loader']
    for path in sorted(entries):
        lines.append(f'{entries[path]}  {path}')
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')

def on_disk():
    found = {}
    if not os.path.isdir(FIGDIR):
        return found
    for name in sorted(os.listdir(FIGDIR)):
        if name.lower().endswith('.webp'):
            found[f'public/figures/{name}'] = os.path.join(FIGDIR, name)
    return found

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--add', action='store_true')
    ap.add_argument('--update', nargs='*', default=[])
    a = ap.parse_args()
    listed = read_manifest()
    disk = on_disk()
    missing = sorted(p for p in listed if p not in disk)
    changed = sorted(p for p in listed if p in disk and sha(disk[p]) != listed[p])
    unlisted = sorted(p for p in disk if p not in listed)
    print(f'manifest {len(listed)} files | on disk {len(disk)} | '
          f'missing {len(missing)} | changed {len(changed)} | unlisted {len(unlisted)}')
    for label, items in (('missing', missing), ('changed', changed), ('unlisted', unlisted)):
        for p in items[:20]:
            print(f'  {label}: {p}')
        if len(items) > 20:
            print(f'  ... and {len(items) - 20} more {label}')
    if not (a.add or a.update):
        return 0 if not (missing or changed or unlisted) else 1
    for p in a.update:
        key = p if p.startswith('public/') else f'public/figures/{p}'
        if key not in disk:
            raise SystemExit(f'cannot update {key}: not on disk')
        listed[key] = sha(disk[key])
        print('updated', key)
    if a.add:
        for p in unlisted:
            listed[p] = sha(disk[p])
            print('added', p)
    for p in missing:
        listed.pop(p, None)
        print('dropped from manifest (file is gone):', p)
    write_manifest(listed)
    print('manifest now', len(listed), 'files')
    return 0

if __name__ == '__main__':
    sys.exit(main())
