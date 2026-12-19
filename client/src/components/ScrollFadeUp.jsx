import { motion } from 'motion/react';

export default function ScrollFadeUp({
  children,
  className = '',
  delay = 0,
  distance = 20,
  duration = 0.48,
}) {
  return (
    <motion.div
      data-scroll-fade
      initial={{ opacity: 0, y: distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
