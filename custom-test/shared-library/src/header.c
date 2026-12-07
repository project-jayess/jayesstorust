#include "jayess.h"
#include "jayess.h"

double (*numeric_export)(double, double) = multiply;
uint8_t (*boolean_export)(void) = isReady;
void (*mixed_parameters)(uint8_t, double) = setWhen;
struct JayessReturn_pair (*array_export)(double) = pair;
struct JayessReturn_optionalRecord (*optional_export)(struct JayessArgument_14_optionalRecord_0, uint8_t) =
    optionalRecord;
