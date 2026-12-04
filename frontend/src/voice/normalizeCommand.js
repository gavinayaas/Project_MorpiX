const tamil={'இடது பக்கம் சுழற்று':'rotate left','வலது பக்கம் சுழற்று':'rotate right','பெரிதாக்கு':'zoom in','சிறிதாக்கு':'zoom out','நிறுத்து':'stop rotation','மீட்டமை':'reset view','அளவுகளைக் காட்டு':'show dimensions'};
export function normalizeCommand(text){const t=text.toLowerCase().trim().replace(/[.!?।]+$/,'');return tamil[t]||t;}
