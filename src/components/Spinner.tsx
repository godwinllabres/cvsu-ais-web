import { Loader, type MantineSize } from '@mantine/core'

const SIZE_MAP: Record<'sm' | 'md' | 'lg', MantineSize> = {
  sm: 'xs',
  md: 'md',
  lg: 'lg',
}

export function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return <Loader size={SIZE_MAP[size]} color="slate" aria-label="Loading" />
}
