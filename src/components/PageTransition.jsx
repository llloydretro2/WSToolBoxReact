import React from "react";
import PropTypes from "prop-types";
import { motion, useReducedMotion } from "framer-motion";

// 简化的页面进入动画（无退出阻塞）
const pageVariants = {
	initial: {
		opacity: 0,
	},
	in: {
		opacity: 1,
	},
};

const getPageTransition = (prefersReducedMotion) => {
	if (prefersReducedMotion) {
		return {
			duration: 0.05,
		};
	}

	return {
		type: "tween",
		ease: "easeOut",
		duration: 0.14,
	};
};

const PageTransition = ({ children }) => {
	const prefersReducedMotion = useReducedMotion();
	const pageTransition = getPageTransition(prefersReducedMotion);

	return (
		<motion.div
			initial="initial"
			animate="in"
			variants={pageVariants}
			transition={pageTransition}
			className="w-full relative flex flex-col min-h-[calc(100dvh-56px)] sm:min-h-[calc(100dvh-64px)] overflow-visible">
			<div className="w-full min-h-full flex-grow overflow-visible pt-0 md:pt-8 pb-6 md:pb-8">
				{children}
			</div>
		</motion.div>
	);
};

PageTransition.propTypes = {
	children: PropTypes.node.isRequired,
};

export default PageTransition;
