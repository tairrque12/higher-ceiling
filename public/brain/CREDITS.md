# Brain surface

`brain-a.rqb`, `brain-b.rqb` and `brain-occ.rqb` are the S-002 sculpted brain (format RQB2, decoded by
`src/landing/brain/rqb.ts`).

- Source: OpenNeuro ds001499, "BOLD5000" (Chang et al., 2019), participant `sub-CSI1`, FreeSurfer
  derivatives (`surf/{lh,rh}.pial`, `surf/{lh,rh}.sulc`, `label/{lh,rh}.aparc.annot`, `mri/aseg.mgz`).
  https://openneuro.org/datasets/ds001499
- License: CC0 (`"License": "CC0"` in the dataset's `dataset_description.json`).
- Citation: Chang et al. 2019, BOLD5000, arXiv:1809.01281.
- Built with the designer's `build-brain-mesh.py` (nibabel, scikit-image, scipy) and `build-brain-lod.mjs`
  (meshoptimizer 1.3, MIT): tier A 40k triangles, tier B 16k, occluder 6k.
