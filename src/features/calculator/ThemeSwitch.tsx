import {
  ActionIcon,
  useComputedColorScheme,
  useMantineColorScheme,
} from '@mantine/core'
import { useMounted } from '@mantine/hooks'

export function ThemeSwitch() {
  const { setColorScheme } = useMantineColorScheme()
  const mounted = useMounted()
  const colorScheme = useComputedColorScheme('light')
  const dark = mounted && colorScheme === 'dark'

  return (
    <ActionIcon
      size={34}
      variant="subtle"
      className="theme-toggle"
      aria-label={dark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      onClick={() => setColorScheme(dark ? 'light' : 'dark')}
    >
      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        aria-hidden="true"
      >
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1" />
          </>
        ) : (
          <path d="M21 14a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z" />
        )}
      </svg>
    </ActionIcon>
  )
}
