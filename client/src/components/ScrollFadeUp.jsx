import { motion } from 'motion/react';

export default function ScrollFadeUp({
  children,
  className = '',
  delay = 0,
  distance = 22,
  duration = 0.55,
}) {
  return (
    <motion.div
      data-scroll-fade
      initial={{ opacity: 0, y: distance, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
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
