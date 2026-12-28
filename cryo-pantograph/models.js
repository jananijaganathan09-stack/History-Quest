(function initializePantographModels(global) {
  function assertFiniteNumber(value, label) {
    if (!Number.isFinite(value)) {
      throw new Error(`${label} must be a finite number.`);
    }
  }

  function createPantographAnchor({ x, y, targetX = x, targetY = y }) {
    [x, y, targetX, targetY].forEach((value) => assertFiniteNumber(value, "Anchor coordinate"));
    return { x, y, targetX, targetY };
  }

  function createLinkedArm({ id, length, angle, side }) {
    assertFiniteNumber(length, "Arm length");
    assertFiniteNumber(angle, "Arm angle");
    if (length <= 0 || ![-1, 1].includes(side)) {
      throw new Error("Arm length must be positive and arm side must be -1 or 1.");
    }
    return { id, length, angle, side };
  }

  function createJoint({ id, x, y, radius }) {
    [x, y, radius].forEach((value) => assertFiniteNumber(value, "Joint value"));
    if (radius <= 0) {
      throw new Error("Joint radius must be positive.");
    }
    return { id, x, y, radius };
  }

  function createTracingPoint({ x, y }) {
    [x, y].forEach((value) => assertFiniteNumber(value, "Tracing point coordinate"));
    return { x, y };
  }

  function createProjectedGiantWallPoint({ x, y, scaleRatio }) {
    [x, y, scaleRatio].forEach((value) => assertFiniteNumber(value, "Projected point value"));
    if (scaleRatio <= 0) {
      throw new Error("Projected point scale ratio must be positive.");
    }
    return { x, y, scaleRatio };
  }

  function createScaleRatio({ value = 1, min = 0.8, max = 1.2, step = 0.2 }) {
    [value, min, max, step].forEach((number) => assertFiniteNumber(number, "Scale ratio value"));
    if (min < 0.5 || max > 2 || max <= min || value < min || value > max || step <= 0 || step > 0.5) {
      throw new Error("Scale ratio bounds and step are invalid.");
    }
    return { value, min, max, step };
  }

  function createBeatTimingSystem({
    bpm,
    beatIntervalMs,
    earlyWindowMs,
    onTimeWindowMs,
    lateWindowMs
  }) {
    [bpm, beatIntervalMs, earlyWindowMs, onTimeWindowMs, lateWindowMs]
      .forEach((value) => assertFiniteNumber(value, "Beat timing value"));

    if (bpm <= 0 || beatIntervalMs <= 0
      || earlyWindowMs <= 0 || onTimeWindowMs <= 0 || lateWindowMs <= 0) {
      throw new Error("Beat timing values must be positive.");
    }
    if (onTimeWindowMs >= earlyWindowMs || onTimeWindowMs >= lateWindowMs) {
      throw new Error("On-time window must be narrower than early and late windows.");
    }

    let startTime = 0;
    let pausedAt = null;

    function reset(now) {
      assertFiniteNumber(now, "Beat timing reset time");
      startTime = now;
      pausedAt = null;
    }

    function pause(now) {
      assertFiniteNumber(now, "Beat timing pause time");
      if (pausedAt === null) {
        pausedAt = now;
      }
    }

    function resume(now) {
      assertFiniteNumber(now, "Beat timing resume time");
      if (pausedAt !== null) {
        startTime += now - pausedAt;
        pausedAt = null;
      }
    }

    function getEffectiveTime(now) {
      assertFiniteNumber(now, "Beat timing current time");
      return pausedAt === null ? now : pausedAt;
    }

    function getBeatState(now) {
      const effectiveNow = getEffectiveTime(now);
      const elapsed = Math.max(0, effectiveNow - startTime);
      const beatIndex = Math.floor(elapsed / beatIntervalMs);
      const beatProgress = (elapsed % beatIntervalMs) / beatIntervalMs;
      const beatTargetAt = startTime + beatIndex * beatIntervalMs;
      const nextBeatAt = beatTargetAt + beatIntervalMs;

      return {
        bpm,
        beatIntervalMs,
        beatIndex,
        beatProgress,
        beatTargetAt,
        nextBeatAt,
        elapsed
      };
    }

    function getNextBeatTime(now) {
      const state = getBeatState(now);
      return state.nextBeatAt;
    }

    function judgeInput(now, targetAt) {
      assertFiniteNumber(targetAt, "Beat target time");
      const difference = getEffectiveTime(now) - targetAt;
      const absoluteDifference = Math.abs(difference);

      if (absoluteDifference <= onTimeWindowMs) {
        return { label: "on-time", difference, absoluteDifference, accepted: true };
      }
      if (difference < 0 && absoluteDifference <= earlyWindowMs) {
        return { label: "early", difference, absoluteDifference, accepted: true };
      }
      if (difference > 0 && absoluteDifference <= lateWindowMs) {
        return { label: "late", difference, absoluteDifference, accepted: true };
      }
      return {
        label: "miss",
        direction: difference < 0 ? "early" : "late",
        difference,
        absoluteDifference,
        accepted: false
      };
    }

    return {
      bpm,
      beatIntervalMs,
      earlyWindowMs,
      onTimeWindowMs,
      lateWindowMs,
      reset,
      pause,
      resume,
      getBeatState,
      getNextBeatTime,
      judgeInput
    };
  }

  function createBlueprintPattern(points) {
    if (!Array.isArray(points) || points.length < 2) {
      throw new Error("Blueprint pattern requires at least two points.");
    }
    return {
      points: points.map((point) => {
        assertFiniteNumber(point.x, "Blueprint point x");
        assertFiniteNumber(point.y, "Blueprint point y");
        return { x: point.x, y: point.y };
      })
    };
  }

  function createGiantWallTargetPath(points) {
    if (!Array.isArray(points) || points.length < 2) {
      throw new Error("Giant-wall target path requires at least two points.");
    }

    function reflectDirection(direction, normal) {
      assertFiniteNumber(direction.x, "Reflection direction x");
      assertFiniteNumber(direction.y, "Reflection direction y");
      assertFiniteNumber(normal.x, "Reflection normal x");
      assertFiniteNumber(normal.y, "Reflection normal y");

      const normalLength = Math.hypot(normal.x, normal.y);
      if (normalLength <= 0) {
        throw new Error("Reflection normal must have a positive length.");
      }

      const unitNormalX = normal.x / normalLength;
      const unitNormalY = normal.y / normalLength;
      const dot = direction.x * unitNormalX + direction.y * unitNormalY;
      return {
        x: direction.x - 2 * dot * unitNormalX,
        y: direction.y - 2 * dot * unitNormalY
      };
    }

    function createReboundRoute({ source, bumper, target, normal }) {
      [source, bumper, target, normal].forEach((point) => {
        assertFiniteNumber(point.x, "Rebound point x");
        assertFiniteNumber(point.y, "Rebound point y");
      });

      const incoming = {
        x: bumper.x - source.x,
        y: bumper.y - source.y
      };
      const reflected = reflectDirection(incoming, normal);
      const reflectedLength = Math.hypot(reflected.x, reflected.y);
      if (reflectedLength <= 0) {
        throw new Error("Rebound reflection cannot have zero length.");
      }

      function createBumperSegment({ start, end, thickness = 24 }) {
        [start, end].forEach((point) => {
          assertFiniteNumber(point.x, "Bumper endpoint x");
          assertFiniteNumber(point.y, "Bumper endpoint y");
        });
        assertFiniteNumber(thickness, "Bumper thickness");
        if (thickness <= 0) {
          throw new Error("Bumper thickness must be positive.");
        }

        const segmentX = end.x - start.x;
        const segmentY = end.y - start.y;
        const length = Math.hypot(segmentX, segmentY);
        if (length <= 0) {
          throw new Error("Bumper segment must have positive length.");
        }

        const tangent = { x: segmentX / length, y: segmentY / length };
        const normal = { x: -tangent.y, y: tangent.x };
        return {
          start: { ...start },
          end: { ...end },
          tangent,
          normal,
          length,
          thickness
        };
      }

      function resolveSweptSegmentCollision({
        previousPosition,
        currentPosition,
        velocity,
        radius,
        segment
      }) {
        [previousPosition, currentPosition, velocity].forEach((point) => {
          assertFiniteNumber(point.x, "Collision point x");
          assertFiniteNumber(point.y, "Collision point y");
        });
        assertFiniteNumber(radius, "Collision radius");
        if (radius <= 0) {
          throw new Error("Collision radius must be positive.");
        }

        const segmentStart = segment.start;
        const segmentEnd = segment.end;
        const tangent = segment.tangent;
        const normal = segment.normal;
        const halfWidth = segment.thickness / 2 + radius;
        const movementX = currentPosition.x - previousPosition.x;
        const movementY = currentPosition.y - previousPosition.y;
        const movementLength = Math.hypot(movementX, movementY);
        if (movementLength <= 0) {
          return null;
        }

        const startRelativeX = previousPosition.x - segmentStart.x;
        const startRelativeY = previousPosition.y - segmentStart.y;
        const previousNormal = startRelativeX * normal.x + startRelativeY * normal.y;
        const currentRelativeX = currentPosition.x - segmentStart.x;
        const currentRelativeY = currentPosition.y - segmentStart.y;
        const currentNormal = currentRelativeX * normal.x + currentRelativeY * normal.y;
        const normalDelta = currentNormal - previousNormal;
        let earliestTime = Infinity;
        let collisionNormal = null;

        if (Math.abs(normalDelta) > 0.00001) {
          [-halfWidth, halfWidth].forEach((face) => {
            const time = (face - previousNormal) / normalDelta;
            if (time < 0 || time > 1 || time >= earliestTime) {
              return;
            }

            const contactX = previousPosition.x + movementX * time;
            const contactY = previousPosition.y + movementY * time;
            const tangentCoordinate = (contactX - segmentStart.x) * tangent.x
              + (contactY - segmentStart.y) * tangent.y;
            if (tangentCoordinate >= -radius && tangentCoordinate <= segment.length + radius) {
              earliestTime = time;
              collisionNormal = face > 0 ? { x: normal.x, y: normal.y } : { x: -normal.x, y: -normal.y };
            }
          });
        }

        const endpointCandidates = [segmentStart, segmentEnd];
        endpointCandidates.forEach((endpoint) => {
          const offsetX = previousPosition.x - endpoint.x;
          const offsetY = previousPosition.y - endpoint.y;
          const a = movementX * movementX + movementY * movementY;
          const b = 2 * (offsetX * movementX + offsetY * movementY);
          const c = offsetX * offsetX + offsetY * offsetY - radius * radius;
          const discriminant = b * b - 4 * a * c;
          if (discriminant < 0) {
            return;
          }

          let time = (-b - Math.sqrt(discriminant)) / (2 * a);
          if (c <= 0 && time < 0) {
            time = 0;
          }
          if (time < 0 || time > 1 || time >= earliestTime) {
            return;
          }

          const contactX = previousPosition.x + movementX * time;
          const contactY = previousPosition.y + movementY * time;
          const normalX = contactX - endpoint.x;
          const normalY = contactY - endpoint.y;
          const normalLength = Math.hypot(normalX, normalY);
          if (normalLength <= 0) {
            const fallbackNormal = normalLength <= 0
              ? { x: normal.x, y: normal.y }
              : { x: normalX / normalLength, y: normalY / normalLength };
            if (!Number.isFinite(fallbackNormal.x) || !Number.isFinite(fallbackNormal.y)) {
              return;
            }
            earliestTime = time;
            collisionNormal = fallbackNormal;
            return;
          }

          earliestTime = time;
          collisionNormal = { x: normalX / normalLength, y: normalY / normalLength };
        });

        if (!Number.isFinite(earliestTime) || !collisionNormal) {
          return null;
        }
        if (!Number.isFinite(collisionNormal.x) || !Number.isFinite(collisionNormal.y)
          || Math.hypot(collisionNormal.x, collisionNormal.y) <= 0) {
          throw new Error("Collision normal is invalid.");
        }

        const dot = velocity.x * collisionNormal.x + velocity.y * collisionNormal.y;
        const reflectedVelocity = {
          x: velocity.x - 2 * dot * collisionNormal.x,
          y: velocity.y - 2 * dot * collisionNormal.y
        };
        const speed = Math.hypot(velocity.x, velocity.y);
        const reflectedSpeed = Math.hypot(reflectedVelocity.x, reflectedVelocity.y);
        if (reflectedSpeed > 0) {
          const speedScale = speed / reflectedSpeed;
          reflectedVelocity.x *= speedScale;
          reflectedVelocity.y *= speedScale;
        }

        return {
          time: earliestTime,
          point: {
            x: previousPosition.x + movementX * earliestTime,
            y: previousPosition.y + movementY * earliestTime
          },
          normal: collisionNormal,
          reflectedVelocity,
          speed
        };
      }

      const toTarget = {
        x: target.x - bumper.x,
        y: target.y - bumper.y
      };
      const targetLength = Math.hypot(toTarget.x, toTarget.y);
      if (targetLength <= 0) {
        throw new Error("Rebound target must differ from the bumper.");
      }

      const reflectedUnit = {
        x: reflected.x / reflectedLength,
        y: reflected.y / reflectedLength
      };
      const targetUnit = {
        x: toTarget.x / targetLength,
        y: toTarget.y / targetLength
      };
      const alignment = reflectedUnit.x * targetUnit.x + reflectedUnit.y * targetUnit.y;
      if (alignment < 0.999) {
        throw new Error("Reflected direction does not reach the rebound target.");
      }

      return {
        source: { ...source },
        bumper: { ...bumper },
        target: { ...target },
        normal: { ...normal },
        incoming,
        reflected,
        alignment
      };
    }
    return {
      points: points.map((point) => {
        assertFiniteNumber(point.x, "Target path point x");
        assertFiniteNumber(point.y, "Target path point y");
        return { x: point.x, y: point.y };
      })
    };
  }

  function createTraceWorkflow({
    blueprintPattern,
    completionTolerance,
    phaseCount,
    projectPoint,
    reboundRoutes = []
  }) {
    if (!blueprintPattern || !Array.isArray(blueprintPattern.points)) {
      throw new Error("Trace workflow requires a blueprint pattern.");
    }
    if (!Number.isFinite(completionTolerance) || completionTolerance <= 0) {
      throw new Error("Trace completion tolerance must be positive.");
    }
    if (!Number.isInteger(phaseCount) || phaseCount <= 0
      || blueprintPattern.points.length !== phaseCount + 1) {
      throw new Error("Trace workflow requires one point more than its phase count.");
    }
    if (typeof projectPoint !== "function") {
      throw new Error("Trace workflow requires a projection function.");
    }
    if (!Array.isArray(reboundRoutes) || reboundRoutes.length !== phaseCount) {
      throw new Error("Trace workflow requires one rebound route per phase.");
    }

    const pattern = createBlueprintPattern(blueprintPattern.points);
    let giantWallTargetPath = createGiantWallTargetPath(
      pattern.points.map((point) => projectPoint(point))
    );
    const routes = reboundRoutes.map((route) => createReboundRoute(route));
    let phaseIndex = 0;
    let segmentProgress = 0;
    let progress = 0;
    let completed = false;
    let distanceToSegment = Infinity;
    let withinTolerance = false;
    let phaseAdvanced = false;
    let reboundAcknowledged = Array(phaseCount).fill(false);

    function rebuildTargetPath(nextProjectPoint) {
      giantWallTargetPath = createGiantWallTargetPath(
        pattern.points.map((point) => nextProjectPoint(point))
      );
    }

    function recordRebound(phaseIndexToRecord) {
      if (!Number.isInteger(phaseIndexToRecord)
        || phaseIndexToRecord < 0
        || phaseIndexToRecord >= phaseCount) {
        throw new Error("Rebound phase index is invalid.");
      }
      reboundAcknowledged[phaseIndexToRecord] = true;
    }

    function isReboundRouteAccepted(projectedPoint) {
      const route = routes[phaseIndex];
      const sourceDistance = Math.hypot(
        projectedPoint.x - route.source.x,
        projectedPoint.y - route.source.y
      );
      const bumperDistance = Math.hypot(
        projectedPoint.x - route.bumper.x,
        projectedPoint.y - route.bumper.y
      );
      const targetDistance = Math.hypot(
        projectedPoint.x - route.target.x,
        projectedPoint.y - route.target.y
      );

      return sourceDistance <= completionTolerance
        || bumperDistance <= completionTolerance
        || targetDistance <= completionTolerance;
    }

    function update(projectedPoint) {
      if (completed) {
        return getState();
      }

      assertFiniteNumber(projectedPoint.x, "Projected trace x");
      assertFiniteNumber(projectedPoint.y, "Projected trace y");

      const start = giantWallTargetPath.points[phaseIndex];
      const end = giantWallTargetPath.points[phaseIndex + 1];
      const segmentX = end.x - start.x;
      const segmentY = end.y - start.y;
      const segmentLengthSquared = segmentX * segmentX + segmentY * segmentY;
      if (segmentLengthSquared <= 0) {
        throw new Error("Trace workflow segment length must be positive.");
      }

      const projection = Math.max(
        0,
        Math.min(
          1,
          ((projectedPoint.x - start.x) * segmentX
            + (projectedPoint.y - start.y) * segmentY) / segmentLengthSquared
        )
      );
      const closestX = start.x + segmentX * projection;
      const closestY = start.y + segmentY * projection;
      const distance = Math.hypot(projectedPoint.x - closestX, projectedPoint.y - closestY);
      distanceToSegment = distance;
      withinTolerance = distance <= completionTolerance;
      phaseAdvanced = false;

      if (withinTolerance
        && isReboundRouteAccepted(projectedPoint)
        && reboundAcknowledged[phaseIndex]) {
        segmentProgress = projection;
        const segmentLength = Math.sqrt(segmentLengthSquared);
        const endpointTolerance = Math.min(0.35, completionTolerance / segmentLength);
        if (segmentProgress >= 1 - endpointTolerance) {
          phaseIndex += 1;
          segmentProgress = 0;
          phaseAdvanced = true;
        }
      }

      completed = phaseIndex >= phaseCount;
      progress = completed
        ? 1
        : (phaseIndex + segmentProgress) / phaseCount;
      return getState();
    }

    function getState() {
      return {
        phaseIndex,
        phaseCount,
        segmentProgress,
        progress,
        completed,
        distanceToSegment,
        withinTolerance,
        phaseAdvanced,
        completionTolerance,
        reboundAcknowledged: [...reboundAcknowledged],
        reboundRoutes: routes.map((route) => ({
          source: { ...route.source },
          bumper: { ...route.bumper },
          target: { ...route.target },
          normal: { ...route.normal },
          incoming: { ...route.incoming },
          reflected: { ...route.reflected }
        })),
        blueprintPattern: {
          points: pattern.points.map((point) => ({ ...point }))
        },
        giantWallTargetPath: {
          points: giantWallTargetPath.points.map((point) => ({ ...point }))
        }
      };
    }

    return {
      update,
      rebuildTargetPath,
      recordRebound,
      getState
    };
  }

  function validateConfiguration(config) {
    if (!config || !Array.isArray(config.arms) || !Array.isArray(config.joints)) {
      throw new Error("Linkage configuration requires arms and joints arrays.");
    }
    if (config.arms.length < 2 || config.joints.length < 2) {
      throw new Error("Linkage configuration requires two arms and two joints.");
    }
    if (!Number.isFinite(config.armExtension) || config.armExtension < 1 || config.armExtension > 2) {
      throw new Error("Arm extension must remain between 1 and 2.");
    }
    if (!Number.isFinite(config.armSpread) || config.armSpread <= 0 || config.armSpread > 200) {
      throw new Error("Arm spread is outside the safe range.");
    }

    const bounds = config.movementBounds;
    if (!bounds || !["minX", "maxX", "minY", "maxY"].every((key) => Number.isFinite(bounds[key]))) {
      throw new Error("Movement bounds must contain finite coordinates.");
    }
    if (bounds.minX >= bounds.maxX || bounds.minY >= bounds.maxY) {
      throw new Error("Movement bounds are impossible.");
    }
    if (bounds.minX < 0 || bounds.maxX > 960 || bounds.minY < 0 || bounds.maxY > 540) {
      throw new Error("Movement bounds exceed the playfield.");
    }
    if (config.arms.some((arm) => arm.side === undefined || ![-1, 1].includes(arm.side))) {
      throw new Error("Each arm requires a valid side.");
    }
    if (!config.joints.some((joint) => joint.id === "left")
      || !config.joints.some((joint) => joint.id === "right")) {
      throw new Error("Linkage requires left and right joints.");
    }
  }

  function createLinkageConfiguration(config) {
    validateConfiguration(config);
    const anchor = createPantographAnchor(config.anchor);
    const scaleRatio = createScaleRatio(config.scaleRatio);
    const arms = config.arms.map(createLinkedArm);
    const joints = config.joints.map(createJoint);
    const tracingPoint = createTracingPoint(config.tracingPoint);
    const projectedPoint = createProjectedGiantWallPoint({
      ...config.projectedPoint,
      scaleRatio: scaleRatio.value
    });
    const configuration = {
      armExtension: config.armExtension,
      armSpread: config.armSpread,
      projectionOrigin: { ...config.projectedPoint },
      tracingOrigin: null,
      movementBounds: { ...config.movementBounds }
    };
    let traceWorkflow = null;

    function refreshDerivedPoints() {
      const armExtension = configuration.armExtension;
      const armSpread = configuration.armSpread * scaleRatio.value;
      const leftArm = arms.find((arm) => arm.side === -1);
      const rightArm = arms.find((arm) => arm.side === 1);
      const leftJoint = joints.find((joint) => joint.id === "left");
      const rightJoint = joints.find((joint) => joint.id === "right");

      if (!leftArm || !rightArm || !leftJoint || !rightJoint) {
        throw new Error("Linkage configuration is missing a required arm or joint.");
      }

      leftJoint.x = anchor.x - leftArm.length * scaleRatio.value * armExtension;
      leftJoint.y = anchor.y + armSpread;
      rightJoint.x = anchor.x + rightArm.length * scaleRatio.value * armExtension;
      rightJoint.y = anchor.y + armSpread;
      tracingPoint.x = anchor.x;
      tracingPoint.y = anchor.y + armSpread * 0.35;

      if (!configuration.tracingOrigin) {
        configuration.tracingOrigin = { x: tracingPoint.x, y: tracingPoint.y };
      }

      const projection = projectPoint(tracingPoint);
      projectedPoint.x = projection.x;
      projectedPoint.y = projection.y;
      projectedPoint.scaleRatio = scaleRatio.value;

      if (traceWorkflow) {
        traceWorkflow.rebuildTargetPath(projectPatternPoint);
      }

      const maximumJointDistance = Math.max(
        Math.hypot(leftJoint.x - anchor.x, leftJoint.y - anchor.y),
        Math.hypot(rightJoint.x - anchor.x, rightJoint.y - anchor.y)
      );
      if (!Number.isFinite(maximumJointDistance) || maximumJointDistance > 400) {
        throw new Error("Linkage geometry exceeds the stable distance limit.");
      }
    }

    function projectPoint(inputPoint) {
      assertFiniteNumber(inputPoint.x, "Input point x");
      assertFiniteNumber(inputPoint.y, "Input point y");
      if (!configuration.tracingOrigin) {
        throw new Error("Tracing origin has not been initialized.");
      }

      return {
        x: configuration.projectionOrigin.x
          + (inputPoint.x - configuration.tracingOrigin.x) * scaleRatio.value,
        y: configuration.projectionOrigin.y
          + (inputPoint.y - configuration.tracingOrigin.y) * scaleRatio.value
      };
    }

    function projectPatternPoint(patternPoint) {
      if (!configuration.tracingOrigin) {
        throw new Error("Tracing origin has not been initialized.");
      }
      return projectPoint({
        x: configuration.tracingOrigin.x + patternPoint.x,
        y: configuration.tracingOrigin.y + patternPoint.y
      });
    }

    function setTarget(x, y) {
      assertFiniteNumber(x, "Target x");
      assertFiniteNumber(y, "Target y");
      anchor.targetX = Math.max(
        configuration.movementBounds.minX,
        Math.min(configuration.movementBounds.maxX, x)
      );
      anchor.targetY = Math.max(
        configuration.movementBounds.minY,
        Math.min(configuration.movementBounds.maxY, y)
      );
    }

    function adjustScale(direction) {
      assertFiniteNumber(direction, "Scale direction");
      if (![-1, 1].includes(direction)) {
        throw new Error("Scale direction must be -1 or 1.");
      }
      const nextValue = Math.max(
        scaleRatio.min,
        Math.min(scaleRatio.max, scaleRatio.value + direction * scaleRatio.step)
      );
      scaleRatio.value = Math.round(nextValue * 100) / 100;
      refreshDerivedPoints();
      return scaleRatio.value;
    }

    function update(deltaSeconds) {
      assertFiniteNumber(deltaSeconds, "Delta time");
      if (deltaSeconds < 0) {
        throw new Error("Delta time cannot be negative.");
      }
      const smoothing = Math.min(1, deltaSeconds * 10);
      anchor.x += (anchor.targetX - anchor.x) * smoothing;
      anchor.y += (anchor.targetY - anchor.y) * smoothing;
      refreshDerivedPoints();
    }

    function reset(nextConfig) {
      validateConfiguration(nextConfig);
      Object.assign(anchor, createPantographAnchor(nextConfig.anchor));
      Object.assign(scaleRatio, createScaleRatio(nextConfig.scaleRatio));
      arms.splice(0, arms.length, ...nextConfig.arms.map(createLinkedArm));
      joints.splice(0, joints.length, ...nextConfig.joints.map(createJoint));
      Object.assign(tracingPoint, createTracingPoint(nextConfig.tracingPoint));
      Object.assign(projectedPoint, createProjectedGiantWallPoint({
        ...nextConfig.projectedPoint,
        scaleRatio: scaleRatio.value
      }));
      configuration.armExtension = nextConfig.armExtension;
      configuration.armSpread = nextConfig.armSpread;
      configuration.projectionOrigin = { ...nextConfig.projectedPoint };
      configuration.tracingOrigin = null;
      configuration.movementBounds = { ...nextConfig.movementBounds };
      refreshDerivedPoints();
      traceWorkflow = createTraceWorkflow({
        ...nextConfig.traceWorkflow,
        projectPoint: projectPatternPoint
      });
    }

    refreshDerivedPoints();
    traceWorkflow = createTraceWorkflow({
      ...config.traceWorkflow,
      projectPoint: projectPatternPoint
    });

    return {
      anchor,
      arms,
      joints,
      tracingPoint,
      projectedPoint,
      scaleRatio,
      configuration,
      setTarget,
      adjustScale,
      update,
      reset,
      projectPoint,
      updateTrace() {
        return traceWorkflow.update(projectedPoint);
      },
      updateTracePoint(tracePoint) {
        return traceWorkflow.update(tracePoint);
      },
      recordRebound(phaseIndex) {
        traceWorkflow.recordRebound(phaseIndex);
      },
      getTraceState() {
        return traceWorkflow.getState();
      },
      getSnapshot() {
        return {
          anchor: { ...anchor },
          arms: arms.map((arm) => ({ ...arm })),
          joints: joints.map((joint) => ({ ...joint })),
          tracingPoint: { ...tracingPoint },
          projectedPoint: { ...projectedPoint },
          scaleRatio: { ...scaleRatio },
          configuration: {
            ...configuration,
            projectionOrigin: { ...configuration.projectionOrigin },
            tracingOrigin: configuration.tracingOrigin
              ? { ...configuration.tracingOrigin }
              : null,
            movementBounds: { ...configuration.movementBounds }
          }
        };
      }
    };
  }

  global.CryoPantographModels = Object.freeze({
    createPantographAnchor,
    createLinkedArm,
    createJoint,
    createTracingPoint,
    createProjectedGiantWallPoint,
    createScaleRatio,
    createBeatTimingSystem,
    createBlueprintPattern,
    createGiantWallTargetPath,
    reflectDirection,
    createReboundRoute,
    createBumperSegment,
    resolveSweptSegmentCollision,
    createTraceWorkflow,
    createLinkageConfiguration
  });
})(window);
