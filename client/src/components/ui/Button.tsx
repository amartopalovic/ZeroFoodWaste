import type { ComponentProps } from 'react'
import { Link, type LinkProps } from 'react-router'

const variants = {
  primary: 'border-transparent bg-ps-500 text-ps-950 hover:bg-ps-400',
  ghost: 'border-ps-700 hover:border-ps-300',
  // For an action that cannot be undone
  danger: 'border-danger hover:bg-ps-900',
}

const sizes = {
  regular: 'px-5 py-3 text-[16px]',
  small: 'px-3.5 py-2 text-[15px]',
}

type StyleProps = {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
  className?: string
}

type ButtonProps = StyleProps &
  (LinkProps | (ComponentProps<'button'> & { to?: undefined }))

// Renders a router link when it is given a destination (to), otherwise a button.
function Button({
  variant = 'primary',
  size = 'regular',
  className = '',
  ...props
}: ButtonProps) {
  const classes = `inline-block rounded-lg border text-center leading-[normal] font-semibold font-stretch-semi-condensed disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`

  if (props.to !== undefined) {
    return <Link {...props} className={classes} />
  }
  return <button type="button" {...props} className={classes} />
}

export default Button
