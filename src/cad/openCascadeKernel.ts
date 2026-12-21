import initOpenCascade from 'opencascade.js'
import type { CadKernel, KernelBoolean } from './evaluateDesignGraph'

type OpenCascade = Awaited<ReturnType<typeof initOpenCascade>>
type NativeShape = ReturnType<InstanceType<OpenCascade['BRepPrimAPI_MakeBox_2']>['Shape']>

/**
 * Thin, deliberately allow-listed OpenCascade adapter.
 *
 * Native objects are Emscripten handles and must be explicitly deleted.
 * The Design Graph evaluator owns returned shapes; this adapter owns and
 * deletes temporary builders, transforms, vectors, and progress objects.
 */
export class OpenCascadeKernel implements CadKernel<NativeShape> {
  private constructor(private readonly oc: OpenCascade) {}

  static async create() {
    return new OpenCascadeKernel(await initOpenCascade())
  }

  box(size: readonly [number, number, number]): NativeShape {
    const maker = new this.oc.BRepPrimAPI_MakeBox_2(...size)
    try {
      return maker.Shape()
    } finally {
      maker.delete()
    }
  }

  cylinder(radius: number, height: number): NativeShape {
    const maker = new this.oc.BRepPrimAPI_MakeCylinder_1(radius, height)
    try {
      return maker.Shape()
    } finally {
      maker.delete()
    }
  }

  transform(
    shape: NativeShape,
    translation: readonly [number, number, number],
    rotationDegrees: readonly [number, number, number],
  ): NativeShape {
    if (rotationDegrees.some(value => Math.abs(value) > Number.EPSILON)) {
      throw new Error('Rotation evaluation is not implemented in kernel milestone 1')
    }

    const transform = new this.oc.gp_Trsf_1()
    const vector = new this.oc.gp_Vec_4(...translation)
    try {
      transform.SetTranslation_1(vector)
      const builder = new this.oc.BRepBuilderAPI_Transform_2(shape, transform, true)
      try {
        return builder.Shape()
      } finally {
        builder.delete()
      }
    } finally {
      vector.delete()
      transform.delete()
    }
  }

  boolean(operation: KernelBoolean, left: NativeShape, right: NativeShape): NativeShape {
    const progress = new this.oc.Message_ProgressRange_1()
    const Builder = operation === 'union'
      ? this.oc.BRepAlgoAPI_Fuse_3
      : operation === 'subtract'
        ? this.oc.BRepAlgoAPI_Cut_3
        : this.oc.BRepAlgoAPI_Common_3
    const builder = new Builder(left, right, progress)
    try {
      builder.Build(new this.oc.Message_ProgressRange_1())
      if (!builder.IsDone() || builder.HasErrors()) {
        throw new Error(`OpenCascade ${operation} operation failed`)
      }
      return builder.Shape()
    } finally {
      builder.delete()
      progress.delete()
    }
  }

  dispose(shape: NativeShape) {
    shape.delete()
  }
}
