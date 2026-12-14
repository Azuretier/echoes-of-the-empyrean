import {Loom} from './bodyLoom'
import {rig} from './bodyRig'
import {bodice} from './armorBodice'
import {sleeves} from './armorSleeves'
import {gloves} from './hands'
import {boots} from './armorBoots'
import {trains} from './clothTrain'

export function pattern() {
  const b=new Loom()
  const r=rig(b)
  bodice(b,r)
  for(const limb of r.sides) {
    boots(b,limb)
    sleeves(b,limb)
    gloves(b,limb)
  }
  trains(b,r)
  return {b,r}
}
