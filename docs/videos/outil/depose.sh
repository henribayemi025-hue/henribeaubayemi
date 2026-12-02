#!/bin/bash
# depose.sh <fichier> <nom-public>  → affiche l'URL publique
J=$(cat /tmp/claude-0/-home-user-henribeaubayemi/46c5ddec-5d8e-5943-95aa-4e0c79f09944/scratchpad/leo/jeton.txt)
python3 -c "import json,sys,base64;print(json.dumps({'jeton':sys.argv[1],'action':'deposer','nom':sys.argv[3],'base64':base64.b64encode(open(sys.argv[2],'rb').read()).decode()}))" "$J" "$1" "$2" > /tmp/claude-0/-home-user-henribeaubayemi/46c5ddec-5d8e-5943-95aa-4e0c79f09944/scratchpad/dep.json
curl -s https://bokwivwizghdlaedczbw.supabase.co/functions/v1/studio-voix -H 'content-type: application/json' -d @/tmp/claude-0/-home-user-henribeaubayemi/46c5ddec-5d8e-5943-95aa-4e0c79f09944/scratchpad/dep.json
echo
