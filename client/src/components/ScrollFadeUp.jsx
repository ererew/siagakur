import { motion } from 'motion/react';

export default function ScrollFadeUp({
  children,
  className = '',
  delay = 0,
  distance = 16,
  duration = 0.46,
}) {
  return (
    <motion.div
      data-scroll-fade
      initial={{ opacity: 0.2, y: distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration,
        delay,
        ease: [0.23, 1, 0.32, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
