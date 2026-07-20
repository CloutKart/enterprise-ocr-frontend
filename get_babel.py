import json

best_file = "node_modules/.cache/babel-loader/ef2b32e2f33fb08d86ed326a1e2e77f4d6d6b09e173756dc8d545ef4e2086d52.json"
with open(best_file, 'r') as f:
    data = json.load(f)
    with open('babel_out.js', 'w') as out:
        out.write(data.get('code', ''))
