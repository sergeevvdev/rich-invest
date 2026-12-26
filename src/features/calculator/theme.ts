import { createTheme } from '@mantine/core'

export const calculatorTheme = createTheme({
  primaryColor: 'ocean',
  colors: {
    ocean: [
      '#edf0ff',
      '#dce3ff',
      '#c2ceff',
      '#a0b0ff',
      '#8295ff',
      '#657bff',
      '#546cfb',
      '#465efb',
      '#3a4ed7',
      '#3040ad',
    ],
  },
  primaryShade: { light: 7, dark: 7 },
  defaultRadius: 'md',
  fontFamily: 'Inter, Segoe UI, DejaVu Sans, sans-serif',
})
