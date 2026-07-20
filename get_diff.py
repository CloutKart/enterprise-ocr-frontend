import json

log_path = "/home/zengeist/.gemini/antigravity-ide/brain/e31007c4-30a6-47b7-8530-daf725133d69/.system_generated/logs/transcript_full.jsonl"
diffs = []
with open(log_path, 'r') as f:
    for line in f:
        try:
            entry = json.loads(line)
            if entry.get('type') == 'TOOL_RESPONSE' and ('replace_file_content' in entry.get('name', '')):
                output = entry.get('output', '')
                if 'FileUpload.js' in output:
                    diffs.append(output)
            
            # Also check if it's the model's PLANNER_RESPONSE where it outputs the TargetContent!
            if entry.get('type') == 'PLANNER_RESPONSE':
                for call in entry.get('tool_calls', []):
                    if 'replace_file_content' in call.get('name', ''):
                        args = call.get('args', {})
                        if 'FileUpload.js' in args.get('TargetFile', ''):
                            diffs.append("TARGET_CONTENT: " + args.get('TargetContent', ''))
        except Exception:
            pass

print(f"Found {len(diffs)} diffs")
if len(diffs) > 0:
    print(diffs[-1][:500])
