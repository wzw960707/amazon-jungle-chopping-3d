// Keep navigation, the riverbed mesh and the water shader on the same shoreline.
export const bank=(z:number)=>-4.26+Math.sin(z*.49)*.66+Math.max(0,z*.44)
export const bankGLSL='float bankX(float z){return -4.26+sin(z*.49)*.66+max(0.,z*.44);}'
