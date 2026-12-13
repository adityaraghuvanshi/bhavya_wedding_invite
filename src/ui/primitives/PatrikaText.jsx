import { m } from 'motion/react';
import { shadows, textStyles } from '../../constants/theme';

/**
 * Every piece of patrika copy renders through here so font family, size, weight and
 * colour always come from theme.textStyles. Pass `revealVariants` to take part in the
 * parent's staggered text reveal.
 */
export default function PatrikaText({
  as = 'p',
  variant = 'body',
  revealVariants,
  halo = true,
  className = '',
  style,
  children,
  ...rest
}) {
  const Tag = m[as] ?? m.p;
  return (
    <Tag
      variants={revealVariants}
      className={className}
      style={{ ...textStyles[variant], textShadow: halo ? shadows.textHalo : undefined, ...style }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
