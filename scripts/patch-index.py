#!/usr/bin/env python3
"""Патчит src/app/index.tsx ветки: колокольчик открывает /notifications и показывает бейдж непрочитанных."""
import pathlib, sys

p = pathlib.Path("src/app/index.tsx")
s = p.read_text(encoding="utf-8")
orig = s

s = s.replace(
    "import { Redirect, useRouter } from 'expo-router';",
    "import { Redirect, useFocusEffect, useRouter } from 'expo-router';",
)
s = s.replace(
    "import { ComponentRef, useEffect, useRef, useState } from 'react';",
    "import { ComponentRef, useCallback, useEffect, useRef, useState } from 'react';",
)
s = s.replace(
    "import { nutrition } from '../data/demo';",
    "import { nutrition } from '../data/demo';\nimport { getUnreadCount, seedNotificationsIfEmpty } from '../data/notifications';",
)
s = s.replace(
    "  const [kcal, setKcal] = useState(0);",
    "  const [kcal, setKcal] = useState(0);\n  const [unread, setUnread] = useState(0);\n  useFocusEffect(useCallback(() => {\n    if (!profile) return;\n    seedNotificationsIfEmpty(profile).then(() => getUnreadCount().then(setUnread)).catch(() => {});\n  }, [profile]));",
)

old = """            <Press label="Уведомления" onPress={() => soon('Уведомления')}>
              <Glass style={s.square}><Ionicons name="notifications-outline" size={24} color={c.text} /><View style={s.dot} /></Glass>
            </Press>"""
new = """            <Press label="Уведомления" onPress={() => router.push('/notifications')}>
              <Glass style={s.square}>
                <Ionicons name="notifications-outline" size={24} color={c.text} />
                {unread > 0 && <View style={s.dot} />}
              </Glass>
            </Press>"""
assert old in s, "bell block not found in index.tsx"
s = s.replace(old, new)

if s == orig:
    print("index.tsx: no changes (already patched?)"); sys.exit(0)
p.write_text(s, encoding="utf-8")
print("index.tsx patched: bell -> /notifications + unread badge")
