import {motion} from 'framer-motion';
import '../../styles/Modules.css';
export default function ModuleFrame({title,description,children}){return <motion.section className="mx-module" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:.25}}><header><small>MORPHIX / WORKSPACE</small><h1>{title}</h1><p>{description}</p></header>{children}</motion.section>}
export function Notice({children}){return <p role="status" className="mx-notice">{children}</p>}
